import { useState } from "react";
import { CalendarDays, Clock3, History, MoreHorizontal, Pencil, Trash2 } from "lucide-react";

export const STATUS_LABELS = {
  todo: "К выполнению",
  in_progress: "В процессе",
  done: "Выполнена",
};
export const PRIORITY_LABELS = { low: "Низкий", medium: "Средний", high: "Высокий" };
const nextStatus = { todo: "in_progress", in_progress: "done", done: "todo" };

function formatDate(value) {
  if (!value) return null;
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}

export default function TaskCard({ task, onEdit, onDelete, onStatus, onHistory }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <article className={`task-card ${task.status === "done" ? "task-completed" : ""}`}>
      <button
        className={`task-check ${task.status === "done" ? "checked" : ""}`}
        aria-label={`Изменить статус: ${STATUS_LABELS[nextStatus[task.status]]}`}
        title={`Изменить статус: ${STATUS_LABELS[nextStatus[task.status]]}`}
        onClick={() => onStatus(task.id, nextStatus[task.status])}
      >
        {task.status === "done" && <span>✓</span>}
      </button>
      <div className="task-main">
        <div className="task-title-row">
          <h3>{task.title}</h3>
          <div className="task-menu-wrap">
            <button className="icon-button" aria-label="Действия с задачей" onClick={() => setMenuOpen(!menuOpen)}><MoreHorizontal size={19} /></button>
            {menuOpen && <div className="task-menu">
              <button onClick={() => { onEdit(task); setMenuOpen(false); }}><Pencil size={15} /> Редактировать</button>
              <button onClick={() => { onHistory(task); setMenuOpen(false); }}><History size={15} /> История статусов</button>
              <button className="danger-action" onClick={() => { onDelete(task); setMenuOpen(false); }}><Trash2 size={15} /> Удалить</button>
            </div>}
          </div>
        </div>
        {task.description && <p className="task-description">{task.description}</p>}
        <div className="task-meta">
          <span className={`priority-badge priority-${task.priority}`}><i />{PRIORITY_LABELS[task.priority]}</span>
          <span className={`status-badge status-${task.status}`}>{STATUS_LABELS[task.status]}</span>
          {task.category_name && <span className="category-badge"><i style={{ backgroundColor: task.category_color }} />{task.category_name}</span>}
          {task.deadline && <span className={`date-badge ${new Date(task.deadline) < new Date() && task.status !== "done" ? "overdue" : ""}`}><CalendarDays size={14} />{formatDate(task.deadline)}</span>}
          {task.reminder_at && <span className="date-badge" title="Напоминание"><Clock3 size={14} />{formatDate(task.reminder_at)}</span>}
        </div>
      </div>
    </article>
  );
}
