import { Clock3, X } from "lucide-react";
import { STATUS_LABELS } from "./TaskCard";

function formatMoment(value) {
  return new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function HistoryModal({ task, history, loading, onClose }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-card history-modal" role="dialog" aria-modal="true" aria-labelledby="history-title">
        <div className="modal-heading"><div><span className="eyebrow">ИЗМЕНЕНИЯ</span><h2 id="history-title">История задачи</h2><p>{task.title}</p></div><button className="icon-button" aria-label="Закрыть" onClick={onClose}><X size={20} /></button></div>
        {loading ? <div className="loading-inline">Загружаем историю…</div> : history.length ? <ol className="history-list">{history.map((item) => <li key={item.id}><span className="history-dot"><Clock3 size={14} /></span><div><strong>{item.old_status ? `${STATUS_LABELS[item.old_status]} → ${STATUS_LABELS[item.new_status]}` : `Создана · ${STATUS_LABELS[item.new_status]}`}</strong><time>{formatMoment(item.changed_at)}</time></div></li>)}</ol> : <p className="empty-note">История изменений пока пуста.</p>}
      </section>
    </div>
  );
}
