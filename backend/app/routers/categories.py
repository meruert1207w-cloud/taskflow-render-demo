import sqlite3

from fastapi import APIRouter, Depends, HTTPException, status

from app.database import get_connection
from app.schemas import CategoryCreate, CategoryPublic
from app.security import get_current_user


router = APIRouter(prefix="/api/categories", tags=["categories"])


@router.get("", response_model=list[CategoryPublic])
def list_categories(user=Depends(get_current_user)):
    with get_connection() as connection:
        rows = connection.execute(
            "SELECT id, name, color FROM categories WHERE user_id = ? ORDER BY name",
            (user["id"],),
        ).fetchall()
    return [dict(row) for row in rows]


@router.post("", response_model=CategoryPublic, status_code=status.HTTP_201_CREATED)
def create_category(payload: CategoryCreate, user=Depends(get_current_user)):
    if not payload.name:
        raise HTTPException(status_code=422, detail="Название категории не может быть пустым")
    try:
        with get_connection() as connection:
            cursor = connection.execute(
                "INSERT INTO categories (user_id, name, color) VALUES (?, ?, ?)",
                (user["id"], payload.name, payload.color),
            )
            row = connection.execute(
                "SELECT id, name, color FROM categories WHERE id = ?", (cursor.lastrowid,)
            ).fetchone()
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=409, detail="Такая категория уже существует")
    return dict(row)


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(category_id: int, user=Depends(get_current_user)):
    with get_connection() as connection:
        cursor = connection.execute(
            "DELETE FROM categories WHERE id = ? AND user_id = ?",
            (category_id, user["id"]),
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Категория не найдена")
