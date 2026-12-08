# TaskFlow

TaskFlow is a Russian-language task manager with a React interface, FastAPI REST API, and persistent SQLite storage. It includes account registration and login, JWT-protected personal tasks, server-side search/filtering/sorting, task statistics, categories, deadline reminders, and status history.

## Requirements

- Python 3.10 or newer
- Node.js 18 or newer and npm

## Start the API

From the repository root, create and activate a virtual environment, then install the backend dependencies:

```powershell
py -m venv backend\.venv
backend\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
uvicorn app.main:app --app-dir backend --reload
```

The API is available at `http://127.0.0.1:8000`; interactive API documentation is at `http://127.0.0.1:8000/docs`. On first startup, SQLite creates `backend/data/tasks.db` and its tables. The database file is intentionally generated locally and is excluded from Git so each installation starts with a private, writable database. Data remains in that file across restarts.

For the prepared teacher demo, see [TEACHER_GUIDE.md](TEACHER_GUIDE.md). The ready-to-share ZIP includes a demo copy of the SQLite database; the Git source itself does not include that local database.

## Start the React app

In another terminal, from the repository root:

```powershell
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`). During local development Vite forwards `/api` requests to `http://127.0.0.1:8000`.

For a separate frontend/API deployment, set `VITE_API_URL` to the API origin before building the frontend and set `TASKS_CORS_ORIGINS` on the API to a comma-separated list of trusted frontend origins.

## Deploy on Render

The root `render.yaml` defines both services: a React **Static Site** and a FastAPI **Web Service**. The API cannot run as a static site because it needs a Python server. The Blueprint configures the API URL, CORS, health check, generated JWT secret, and SQLite path.

1. Push this project to a GitHub repository accessible to your Render account.
2. In Render, choose **New → Blueprint**, connect that repository, and apply the `render.yaml` configuration.
3. When both deploys finish, open the `taskflow-frontend` URL shown in Render. The API is available at the `taskflow-api` URL; append `/docs` for Swagger.

The API is configured with a persistent 1 GB disk so SQLite data survives deploys and restarts. Render only supports persistent disks on paid services, so the API plan in the Blueprint is paid; check Render's current pricing before applying it. The static frontend can use Render's free static hosting. If you change either service's Render name, update the corresponding `VITE_API_URL` and `TASKS_CORS_ORIGINS` values as well.

The hosted service starts with a new, empty database on its persistent disk. Register an account on the deployed site to begin using it; the demo database included in the teacher ZIP is for local runs and is not copied to Render's disk.

## Configuration

| Environment variable | Default | Description |
| --- | --- | --- |
| `TASKS_DATABASE_PATH` | `backend/data/tasks.db` | SQLite database location |
| `TASKS_JWT_SECRET` | development placeholder | Secret used to sign access tokens; set a long random value outside local development |
| `TASKS_ACCESS_TOKEN_MINUTES` | `60` | Access-token lifetime |
| `TASKS_CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed browser origins |
| `VITE_API_URL` | empty | Optional API origin for the frontend |

Example PowerShell setup for a non-development API:

```powershell
$env:TASKS_JWT_SECRET = "replace-with-a-long-random-secret"
$env:TASKS_CORS_ORIGINS = "https://your-frontend.example"
uvicorn app.main:app --app-dir backend
```

## API overview

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/tasks` supports `q`, `status`, `priority`, `category_id`, `sort_by` (`created_at` or `deadline`) and `sort_order` (`asc` or `desc`)
- `POST /api/tasks`, `PATCH /api/tasks/{id}`, `DELETE /api/tasks/{id}`
- `GET /api/tasks/{id}/history`
- `GET /api/categories`, `POST /api/categories`, `DELETE /api/categories/{id}`
- `GET /api/stats`

All task, category, history, and statistics routes require an `Authorization: Bearer <token>` header. Users can only access records belonging to their account; password hashes are stored instead of plaintext passwords.

## Tests

Run backend API and data-isolation tests from the repository root:

```powershell
pip install -r backend\requirements.txt
pip install httpx pytest
pytest -q
```

Build the frontend with `npm run build`.
