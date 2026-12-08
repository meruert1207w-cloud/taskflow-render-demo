import os
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parents[1]
DATABASE_PATH = Path(os.getenv("TASKS_DATABASE_PATH", BASE_DIR / "data" / "tasks.db"))
JWT_SECRET = os.getenv("TASKS_JWT_SECRET", "replace-this-secret-before-public-deployment")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_MINUTES = int(os.getenv("TASKS_ACCESS_TOKEN_MINUTES", "60"))
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "TASKS_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]
