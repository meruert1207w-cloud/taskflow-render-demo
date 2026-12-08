import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bell, CalendarDays, Check, ChevronDown, CircleHelp, LogOut, Plus, Search, Settings2, SlidersHorizontal, Sparkles, Tag, X } from "lucide-react";
import { taskApi } from "../api/client";
import { useAuth } from "../context/AuthContext";
import HistoryModal from "../components/HistoryModal";
import StatCard from "../components/StatCard";
import TaskCard from "../components/TaskCard";
import TaskModal from "../components/TaskModal";

const EMPTY_STATS = { total: 0, completed: 0, active: 0, completion_percent: 0 };
const DEFAULT_FILTERS = { q: "", status: "", priority: "", category_id: "", sort_by: "created_at", sort_order: "desc" };

export default function Dashboard() {
  const { token, user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalTask, setModalTask] = useState(undefined);
  const [saving, setSaving] = useState(false);
  const [historyTask, setHistoryTask] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [showCategories, setShowCategories] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const searchInput = useRef(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [nextTasks, nextCategories, nextStats] = await Promise.all([
        taskApi.list(token, filters),
        taskApi.categories(token),
        taskApi.stats(token),
      ]);
      setTasks(nextTasks);
      setCategories(nextCategories);
      setStats(nextStats);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [token, filters]);

  useEffect(() => {
    const timer = window.setTimeout(refresh, filters.q ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [refresh, filters.q]);

  useEffect(() => {
    function focusSearch(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInput.current?.focus();
      }
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  const greetingName = useMemo(() => user?.full_name?.trim().split(/\s+/)[0] || "снова", [user]);
  const todayLabel = useMemo(() => new Intl.DateTimeFormat("ru-RU", { weekday: "long", day: "numeric", month: "long" }).format(new Date()), []);

  async function saveTask(data) {
    setSaving(true);
    try {
      if (modalTask) await taskApi.update(token, modalTask.id, data);
      else await taskApi.create(token, data);
      setModalTask(undefined);
      await refresh();
    } catch (requestError) {
      throw requestError;
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(id, status) {
    try {
      await taskApi.update(token, id, { status });
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function deleteTask(task) {
    if (!window.confirm(`Удалить задачу «${task.title}»? Это действие нельзя отменить.`)) return;
    try {
      await taskApi.remove(token, task.id);
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function openHistory(task) {
    setHistoryTask(task);
    setHistory([]);
    setHistoryLoading(true);
    try {
      setHistory(await taskApi.history(token, task.id));
    } catch (requestError) {
      setError(requestError.message);
      setHistoryTask(null);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function addCategory(event) {
    event.preventDefault();
    setCategoryError("");
    try {
      await taskApi.createCategory(token, { name: newCategory.trim(), color: "#6377ec" });
      setNewCategory("");
      await refresh();
    } catch (requestError) {
      setCategoryError(requestError.message);
    }
  }

  async function removeCategory(category) {
    if (!window.confirm(`Удалить категорию «${category.name}»? Задачи останутся без категории.`)) return;
    try {
      await taskApi.removeCategory(token, category.id);
      if (filters.category_id === String(category.id)) setFilters((current) => ({ ...current, category_id: "" }));
      await refresh();
    } catch (requestError) {
      setCategoryError(requestError.message);
    }
  }

  function changeFilter(event) {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <a className="brand" href="#"><span className="brand-mark"><Check size={18} strokeWidth={3} /></span>taskflow<span className="brand-period">.</span></a>
        <div className="side-section-label">РАБОЧЕЕ ПРОСТРАНСТВО</div>
        <button className="side-link active"><span className="nav-icon"><CalendarDays size={17} /></span>Мои задачи<span className="side-count">{stats.active}</span></button>
        <button className={`side-link ${showCategories ? "active-soft" : ""}`} onClick={() => setShowCategories(!showCategories)}><span className="nav-icon"><Tag size={17} /></span>Категории<ChevronDown className={`side-chevron ${showCategories ? "rotated" : ""}`} size={15} /></button>
        {showCategories && <div className="category-list">
          {categories.map((category) => <div className="side-category" key={category.id}><button onClick={() => setFilters((current) => ({ ...current, category_id: current.category_id === String(category.id) ? "" : String(category.id) }))} className={filters.category_id === String(category.id) ? "selected" : ""}><i style={{ background: category.color }} />{category.name}</button><button aria-label={`Удалить категорию ${category.name}`} onClick={() => removeCategory(category)}><X size={13} /></button></div>)}
          <form className="category-create" onSubmit={addCategory}><input value={newCategory} onChange={(event) => setNewCategory(event.target.value)} maxLength="40" placeholder="Новая категория" required /><button aria-label="Добавить категорию"><Plus size={16} /></button></form>
          {categoryError && <p className="category-error">{categoryError}</p>}
        </div>}
        <div className="sidebar-bottom">
          <div className="sidebar-tip"><Sparkles size={17} /><strong>Совет дня</strong><p>Самые важные дела — в первую очередь. Остальное подождёт.</p></div>
          <button className="side-link help-link"><span className="nav-icon"><CircleHelp size={17} /></span>Помощь</button>
          <div className="profile-row"><div className="profile-avatar">{user?.full_name?.[0]?.toUpperCase() || "?"}</div><div className="profile-info"><strong>{user?.full_name}</strong><span>{user?.email}</span></div><button className="icon-button logout-button" onClick={logout} title="Выйти" aria-label="Выйти"><LogOut size={17} /></button></div>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="topbar"><div className="breadcrumb">Рабочее пространство <span>/</span> <strong>Мои задачи</strong></div><div className="top-actions"><span className="today-label"><CalendarDays size={15} />{todayLabel}</span><button className="icon-button notification-button" aria-label="Напоминания" title="Напоминания о дедлайнах отображаются в карточках задач"><Bell size={18} /><i /></button></div></header>
        <div className="dashboard-content">
          <section className="welcome-row"><div><span className="eyebrow">ВАШ ЛИЧНЫЙ ПРОГРЕСС</span><h1>Доброе утро, {greetingName}<span className="wave">✦</span></h1><p>Давайте сделаем этот день продуктивным.</p></div><button className="button button-primary create-button" onClick={() => setModalTask(null)}><Plus size={18} />Новая задача</button></section>
          <section className="stats-grid" aria-label="Статистика задач"><StatCard type="total" label="Всего задач" value={stats.total} /><StatCard type="completed" label="Выполнено" value={stats.completed} /><StatCard type="active" label="В работе" value={stats.active} /><StatCard type="percent" label="Прогресс" value={stats.completion_percent} suffix="%" /></section>
          <section className="tasks-section">
            <div className="tasks-heading"><div><h2>Мои задачи <span className="task-total">{tasks.length}</span></h2><p>Всё важное — в одном месте</p></div><div className="sort-control"><SlidersHorizontal size={16} /><select name="sort_by" value={filters.sort_by} onChange={changeFilter}><option value="created_at">По дате создания</option><option value="deadline">По дедлайну</option></select><button title={filters.sort_order === "desc" ? "Сначала новые" : "Сначала старые"} onClick={() => setFilters((current) => ({ ...current, sort_order: current.sort_order === "desc" ? "asc" : "desc" }))}>{filters.sort_order === "desc" ? "↓" : "↑"}</button></div></div>
            <div className="filter-toolbar">
              <label className="search-field"><Search size={17} /><input ref={searchInput} name="q" value={filters.q} onChange={changeFilter} placeholder="Найти задачу..." /><kbd>⌘ K</kbd></label>
              <div className="filter-select"><Settings2 size={15} /><select aria-label="Фильтр по статусу" name="status" value={filters.status} onChange={changeFilter}><option value="">Все статусы</option><option value="todo">К выполнению</option><option value="in_progress">В процессе</option><option value="done">Выполнена</option></select></div>
              <div className="filter-select"><select aria-label="Фильтр по приоритету" name="priority" value={filters.priority} onChange={changeFilter}><option value="">Все приоритеты</option><option value="high">Высокий</option><option value="medium">Средний</option><option value="low">Низкий</option></select></div>
              {(filters.status || filters.priority || filters.q || filters.category_id) && <button className="clear-filters" onClick={() => setFilters(DEFAULT_FILTERS)}>Сбросить<X size={14} /></button>}
            </div>
            {error && <div role="alert" className="error-banner">{error}<button onClick={() => setError("")}><X size={16} /></button></div>}
            {loading ? <div className="loading-state"><div className="spinner" /><p>Загружаем ваши задачи…</p></div> : tasks.length ? <div className="task-list">{tasks.map((task) => <TaskCard key={task.id} task={task} onEdit={setModalTask} onDelete={deleteTask} onStatus={changeStatus} onHistory={openHistory} />)}</div> : <div className="empty-state"><div className="empty-illustration"><Check size={28} /></div><h3>{filters.q || filters.status || filters.priority || filters.category_id ? "Ничего не найдено" : "Пока нет задач"}</h3><p>{filters.q || filters.status || filters.priority || filters.category_id ? "Измените поиск или фильтры, чтобы увидеть задачи." : "Добавьте первую задачу — и пусть идеи превращаются в результат."}</p>{!filters.q && !filters.status && !filters.priority && !filters.category_id && <button className="button button-primary" onClick={() => setModalTask(null)}><Plus size={17} />Создать первую задачу</button>}</div>}
          </section>
          <footer className="content-footer">Сделано с заботой о вашем фокусе <span>·</span> TaskFlow</footer>
        </div>
      </main>
      {modalTask !== undefined && <TaskModal task={modalTask} categories={categories} onClose={() => setModalTask(undefined)} onSave={saveTask} saving={saving} />}
      {historyTask && <HistoryModal task={historyTask} history={history} loading={historyLoading} onClose={() => setHistoryTask(null)} />}
    </div>
  );
}
