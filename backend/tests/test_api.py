import sys
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config import DATABASE_PATH
from app.main import app as fastapi_app


class TaskFlowApiTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.original_path = DATABASE_PATH
        import app.config as config_module

        config_module.DATABASE_PATH = Path(self.temp_dir.name) / "test.db"
        import app.database as database_module

        database_module.DATABASE_PATH = config_module.DATABASE_PATH
        self.client_context = TestClient(fastapi_app)
        self.client = self.client_context.__enter__()
        self.alice = self.register("alice@example.com")
        self.bob = self.register("bob@example.com")

    def tearDown(self):
        self.client_context.__exit__(None, None, None)
        import app.config as config_module
        import app.database as database_module

        config_module.DATABASE_PATH = self.original_path
        database_module.DATABASE_PATH = self.original_path
        self.temp_dir.cleanup()

    def register(self, email):
        response = self.client.post(
            "/api/auth/register",
            json={"full_name": "Test User", "email": email, "password": "securepass123"},
        )
        self.assertEqual(response.status_code, 201)
        return response.json()

    def auth(self, account):
        return {"Authorization": f"Bearer {account['access_token']}"}

    def test_auth_task_crud_search_stats_and_history(self):
        headers = self.auth(self.alice)
        self.assertEqual(self.client.get("/api/tasks").status_code, 401)
        created = self.client.post(
            "/api/tasks",
            headers=headers,
            json={"title": "Prepare report", "priority": "high", "deadline": "2027-01-15T12:00:00Z"},
        )
        self.assertEqual(created.status_code, 201)
        task = created.json()
        self.assertEqual(task["status"], "todo")

        changed = self.client.patch(
            f"/api/tasks/{task['id']}",
            headers=headers,
            json={"status": "done", "title": "Finalize report"},
        )
        self.assertEqual(changed.status_code, 200)
        self.assertEqual(changed.json()["status"], "done")
        self.assertEqual(changed.json()["title"], "Finalize report")
        self.assertEqual(len(self.client.get(f"/api/tasks/{task['id']}/history", headers=headers).json()), 2)

        filtered = self.client.get("/api/tasks?q=Finalize&status=done&priority=high", headers=headers)
        self.assertEqual([item["id"] for item in filtered.json()], [task["id"]])
        self.assertEqual(self.client.get("/api/stats", headers=headers).json()["completion_percent"], 100)

        self.assertEqual(self.client.delete(f"/api/tasks/{task['id']}", headers=headers).status_code, 204)
        self.assertEqual(self.client.get("/api/tasks", headers=headers).json(), [])

    def test_user_cannot_access_another_users_task(self):
        created = self.client.post(
            "/api/tasks", headers=self.auth(self.alice), json={"title": "Private"}
        )
        task_id = created.json()["id"]
        bob_headers = self.auth(self.bob)
        self.assertEqual(self.client.get("/api/tasks", headers=bob_headers).json(), [])
        self.assertEqual(
            self.client.patch(f"/api/tasks/{task_id}", headers=bob_headers, json={"title": "Stolen"}).status_code,
            404,
        )
        self.assertEqual(self.client.delete(f"/api/tasks/{task_id}", headers=bob_headers).status_code, 404)

    def test_categories_are_owned_and_can_be_assigned_to_tasks(self):
        alice_headers = self.auth(self.alice)
        bob_headers = self.auth(self.bob)
        category = self.client.post(
            "/api/categories",
            headers=alice_headers,
            json={"name": "Работа", "color": "#123456"},
        )
        self.assertEqual(category.status_code, 201)
        self.assertEqual(self.client.get("/api/categories", headers=bob_headers).json(), [])

        rejected = self.client.post(
            "/api/tasks",
            headers=bob_headers,
            json={"title": "Cross-account", "category_id": category.json()["id"]},
        )
        self.assertEqual(rejected.status_code, 404)

        created = self.client.post(
            "/api/tasks",
            headers=alice_headers,
            json={
                "title": "Categorized",
                "category_id": category.json()["id"],
                "reminder_at": "2027-01-10T09:00:00Z",
            },
        )
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.json()["category_name"], "Работа")
        self.assertEqual(
            self.client.delete(f"/api/categories/{category.json()['id']}", headers=alice_headers).status_code,
            204,
        )
        self.assertIsNone(self.client.get("/api/tasks", headers=alice_headers).json()[0]["category_id"])

    def test_validation_duplicate_account_and_login(self):
        invalid = self.client.post(
            "/api/tasks", headers=self.auth(self.alice), json={"title": "", "priority": "urgent"}
        )
        self.assertEqual(invalid.status_code, 422)
        duplicate = self.client.post(
            "/api/auth/register",
            json={"full_name": "Someone", "email": "alice@example.com", "password": "securepass123"},
        )
        self.assertEqual(duplicate.status_code, 409)
        from app.database import get_connection

        with get_connection() as connection:
            password_hash = connection.execute(
                "SELECT password_hash FROM users WHERE email = ?",
                ("alice@example.com",),
            ).fetchone()["password_hash"]
        self.assertNotEqual(password_hash, "securepass123")
        self.assertTrue(password_hash.startswith("$argon2id$"))
        logged_in = self.client.post(
            "/api/auth/login", json={"email": "alice@example.com", "password": "securepass123"}
        )
        self.assertEqual(logged_in.status_code, 200)
        self.assertNotIn("password_hash", logged_in.json()["user"])
        self.assertEqual(
            self.client.get("/api/tasks", headers={"Authorization": "Bearer invalid"}).status_code,
            401,
        )


if __name__ == "__main__":
    unittest.main()
