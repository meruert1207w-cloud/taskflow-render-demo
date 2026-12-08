import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { PRIORITY_LABELS, STATUS_LABELS } from "./TaskCard";

function toLocalInput(value) {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function TaskModal({ task, categories, onClose, onSave, saving }) {
  const [form, setForm] = useState({
    title: task?.title || "",
    description: task?.description || "",
    deadline: toLocalInput(task?.deadline),
    reminder_at: toLocalInput(task?.reminder_at),
    priority: task?.priority || "medium",
    status: task?.status || "todo",
    category_id: task?.category_id ? String(task.category_id) : "",
  });
  const [error, setError] = useState("");

  useEffect(() => {
    const handleKey = (event) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (!form.title.trim()) {
      setError("Введите название задачи");
      return;
    }
    const data = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      deadline: form.deadline ? new Date(form.deadline).toISOString() : null,
      reminder_at: form.reminder_at ? new Date(form.reminder_at).toISOString() : null,
      category_id: form.category_id ? Number(form.category_id) : null,
    };
    try {
      await onSave(data);
    } catch (saveError) {
      setError(saveError.message);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="task-modal-title">
        <div className="modal-heading">
          <div><span className="eyebrow">{task ? "ОБНОВИТЕ ДЕТАЛИ" : "НОВАЯ ЗАДАЧА"}</span><h2 id="task-modal-title">{task ? "Редактировать задачу" : "Создать задачу"}</h2></div>
          <button className="icon-button" aria-label="Закрыть" onClick={onClose}><X size={20} /></button>
        </div>
        <form className="task-form" onSubmit={submit}>
          <label>Название задачи<input name="title" autoFocus maxLength="160" placeholder="Например, подготовить презентацию" value={form.title} onChange={change} /></label>
          <label>Описание <span className="optional">необязательно</span><textarea name="description" rows="3" maxLength="4000" placeholder="Добавьте подробности..." value={form.description} onChange={change} /></label>
          <div className="form-grid">
            <label>Приоритет<select name="priority" value={form.priority} onChange={change}>{Object.entries(PRIORITY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label>Статус<select name="status" value={form.status} onChange={change}>{Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          </div>
          <label>Категория<select name="category_id" value={form.category_id} onChange={change}><option value="">Без категории</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <div className="form-grid">
            <label>Дедлайн<input type="datetime-local" name="deadline" value={form.deadline} onChange={change} /></label>
            <label>Напомнить<input type="datetime-local" name="reminder_at" value={form.reminder_at} onChange={change} /></label>
          </div>
          {error && <div className="form-error">{error}</div>}
          <div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Отмена</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? "Сохраняем..." : task ? "Сохранить изменения" : "Создать задачу"}</button></div>
        </form>
      </section>
    </div>
  );
}
