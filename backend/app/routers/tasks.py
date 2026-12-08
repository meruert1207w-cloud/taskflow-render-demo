from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.database import get_connection
from app.models import TaskPriority, TaskStatus
from app.schemas import StatusHistoryItem, TaskCreate, TaskPublic, TaskUpdate
from app.security import get_current_user


router = APIRouter(prefix="/api/tasks", tags=["tasks"])
TASK_SELECT = """
    SELECT t.id, t.title, t.description, t.created_at, t.deadline, t.reminder_at,
           t.priority, t.status, t.category_id, c.name AS category_name,
           c.color AS category_color
    FROM tasks t LEFT JOIN categories c ON c.id = t.category_id
"""


def validate_category(connection, category_id, user_id):
    if category_id is None:
        return
    category = connection.execute(
        "SELECT id FROM categories WHERE id = ? AND user_id = ?",
        (category_id, user_id),
    ).fetchone()
    if category is None:
        raise HTTPException(status_code=404, detail="Категория не найдена")


def record_status(connection, task_id, old_status, new_status):
    connection.execute(
        "INSERT INTO task_status_history (task_id, old_status, new_status) VALUES (?, ?, ?)",
        (task_id, old_status, new_status),
    )


@router.get("", response_model=list[TaskPublic])
def list_tasks(
    q: str | None = Query(default=None, max_length=160),
    task_status: TaskStatus | None = Query(default=None, alias="status"),
    priority: TaskPriority | None = None,
    category_id: int | None = Query(default=None, gt=0),
    sort_by: str = Query(default="created_at", pattern="^(created_at|deadline)$"),
    sort_order: str = Query(default="desc", pattern="^(asc|desc)$"),
    user=Depends(get_current_user),
):
    clauses = ["t.user_id = ?"]
    values = [user["id"]]
    if q and q.strip():
        clauses.append("t.title LIKE ?")
        values.append(f"%{q.strip()}%")
    if task_status:
        clauses.append("t.status = ?")
        values.append(task_status.value)
    if priority:
        clauses.append("t.priority = ?")
        values.append(priority.value)
    if category_id:
        clauses.append("t.category_id = ?")
        values.append(category_id)
    with get_connection() as connection:
        rows = connection.execute(
            f"{TASK_SELECT} WHERE {' AND '.join(clauses)} "
            f"ORDER BY t.{sort_by} {sort_order.upper()} NULLS LAST, t.id DESC",
            values,
        ).fetchall()
    return [dict(row) for row in rows]


@router.post("", response_model=TaskPublic, status_code=status.HTTP_201_CREATED)
def create_task(payload: TaskCreate, user=Depends(get_current_user)):
    with get_connection() as connection:
        validate_category(connection, payload.category_id, user["id"])
        cursor = connection.execute(
            """INSERT INTO tasks
               (user_id, category_id, title, description, deadline, reminder_at, priority, status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                user["id"],
                payload.category_id,
                payload.title,
                payload.description,
                payload.deadline.isoformat() if payload.deadline else None,
                payload.reminder_at.isoformat() if payload.reminder_at else None,
                payload.priority.value,
                payload.status.value,
            ),
        )
        task_id = cursor.lastrowid
        record_status(connection, task_id, None, payload.status.value)
        row = connection.execute(f"{TASK_SELECT} WHERE t.id = ?", (task_id,)).fetchone()
    return dict(row)


@router.patch("/{task_id}", response_model=TaskPublic)
def update_task(task_id: int, payload: TaskUpdate, user=Depends(get_current_user)):
    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=422, detail="Не указаны поля для обновления")
    with get_connection() as connection:
        current = connection.execute(
            "SELECT * FROM tasks WHERE id = ? AND user_id = ?", (task_id, user["id"])
        ).fetchone()
        if current is None:
            raise HTTPException(status_code=404, detail="Задача не найдена")
        if "category_id" in updates:
            validate_category(connection, updates["category_id"], user["id"])
        for field in ("description", "priority", "status"):
            if field in updates and updates[field] is None:
                raise HTTPException(status_code=422, detail=f"Поле {field} не может быть пустым")
        if "title" in updates and not updates["title"]:
            raise HTTPException(status_code=422, detail="Название задачи не может быть пустым")
        old_status = current["status"]
        if "status" in updates:
            updates["status"] = updates["status"].value
        if "priority" in updates:
            updates["priority"] = updates["priority"].value
        for field in ("deadline", "reminder_at"):
            if field in updates and updates[field] is not None:
                updates[field] = updates[field].isoformat()
        assignments = ", ".join(f"{field} = ?" for field in updates)
        connection.execute(
            f"UPDATE tasks SET {assignments} WHERE id = ? AND user_id = ?",
            [*updates.values(), task_id, user["id"]],
        )
        new_status = updates.get("status", old_status)
        if new_status != old_status:
            record_status(connection, task_id, old_status, new_status)
        row = connection.execute(f"{TASK_SELECT} WHERE t.id = ?", (task_id,)).fetchone()
    return dict(row)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task_id: int, user=Depends(get_current_user)):
    with get_connection() as connection:
        cursor = connection.execute(
            "DELETE FROM tasks WHERE id = ? AND user_id = ?", (task_id, user["id"])
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Задача не найдена")


@router.get("/{task_id}/history", response_model=list[StatusHistoryItem])
def task_history(task_id: int, user=Depends(get_current_user)):
    with get_connection() as connection:
        task = connection.execute(
            "SELECT id FROM tasks WHERE id = ? AND user_id = ?", (task_id, user["id"])
        ).fetchone()
        if task is None:
            raise HTTPException(status_code=404, detail="Задача не найдена")
        rows = connection.execute(
            """SELECT id, old_status, new_status, changed_at
               FROM task_status_history WHERE task_id = ? ORDER BY changed_at DESC, id DESC""",
            (task_id,),
        ).fetchall()
    return [dict(row) for row in rows]
