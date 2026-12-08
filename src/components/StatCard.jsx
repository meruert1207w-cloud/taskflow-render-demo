import { CheckCircle2, CircleDashed, ListTodo, TrendingUp } from "lucide-react";

const icons = {
  total: ListTodo,
  completed: CheckCircle2,
  active: CircleDashed,
  percent: TrendingUp,
};

export default function StatCard({ type, label, value, suffix = "" }) {
  const Icon = icons[type];
  return (
    <article className={`stat-card stat-${type}`}>
      <div className="stat-top"><span>{label}</span><Icon size={19} /></div>
      <div className="stat-value">{value}{suffix}</div>
    </article>
  );
}
