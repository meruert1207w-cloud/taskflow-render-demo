import { useState } from "react";
import { ArrowRight, Check, CircleCheckBig, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function AuthPage() {
  const { login, register } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ full_name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setError("");
  }
  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isRegister) await register(form);
      else await login({ email: form.email, password: form.password });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-aside">
        <a className="brand brand-light" href="#"><span className="brand-mark"><Check size={18} strokeWidth={3} /></span>taskflow<span className="brand-period">.</span></a>
        <div className="aside-copy"><span className="eyebrow">ПЛАНИРУЙ. ДЕЛАЙ. ГОТОВО.</span><h1>Твои планы,<br /><em>в правильном</em><br />ритме.</h1><p>Меньше хаоса в голове — больше сделанного за день.</p></div>
        <div className="aside-bottom"><div className="avatar-stack"><span>А</span><span>М</span><span>К</span><span>+</span></div><span>Маленькие шаги — большие результаты</span></div>
        <div className="auth-orb orb-one" /><div className="auth-orb orb-two" />
      </section>
      <section className="auth-main">
        <div className="auth-card">
          <div className="mobile-brand"><a className="brand" href="#"><span className="brand-mark"><Check size={18} strokeWidth={3} /></span>taskflow<span className="brand-period">.</span></a></div>
          <div className="auth-title"><span className="auth-icon"><Sparkles size={18} /></span><h2>{isRegister ? "Создайте аккаунт" : "С возвращением!"}</h2><p>{isRegister ? "Пара минут — и ваш план на день готов." : "Войдите, чтобы продолжить свой путь."}</p></div>
          <form onSubmit={submit} className="auth-form">
            {isRegister && <label>Как вас зовут<input name="full_name" value={form.full_name} onChange={change} autoComplete="name" minLength="2" maxLength="80" placeholder="Александр" required /></label>}
            <label>Электронная почта<input type="email" name="email" value={form.email} onChange={change} autoComplete="email" placeholder="you@example.com" required /></label>
            <label>Пароль<input type="password" name="password" value={form.password} onChange={change} autoComplete={isRegister ? "new-password" : "current-password"} minLength="8" placeholder="Минимум 8 символов" required /></label>
            {error && <div role="alert" className="form-error">{error}</div>}
            <button className="button button-primary auth-submit" disabled={busy}>{busy ? "Подождите…" : isRegister ? "Создать аккаунт" : "Войти"}<ArrowRight size={17} /></button>
          </form>
          <div className="auth-switch">{isRegister ? "Уже есть аккаунт?" : "Впервые с нами?"}<button onClick={() => { setIsRegister(!isRegister); setError(""); }}> {isRegister ? "Войти" : "Создать аккаунт"}</button></div>
          <div className="auth-promise"><CircleCheckBig size={15} /> Ваши задачи доступны только вам</div>
        </div>
        <span className="auth-footer">СОСРЕДОТОЧЬТЕСЬ НА ВАЖНОМ</span>
      </section>
    </main>
  );
}
