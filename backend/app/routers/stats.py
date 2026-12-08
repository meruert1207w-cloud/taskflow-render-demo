from fastapi import APIRouter, Depends

from app.database import get_connection
from app.schemas import TaskStats
from app.security import get_current_user


router = APIRouter(prefix="/api/stats", tags=["statistics"])


@router.get("", response_model=TaskStats)
def get_stats(user=Depends(get_current_user)):
    with get_connection() as connection:
        row = connection.execute(
            """SELECT COUNT(*) AS total,
                      SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS completed
               FROM tasks WHERE user_id = ?""",
            (user["id"],),
        ).fetchone()
    total = row["total"] or 0
    completed = row["completed"] or 0
    active = total - completed
    return {
        "total": total,
        "completed": completed,
        "active": active,
        "completion_percent": round(completed / total * 100, 1) if total else 0,
    }
