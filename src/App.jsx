import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import { useAuth } from "./context/AuthContext";

export default function App() {
  const { user, checking } = useAuth();
  if (checking) return <div className="session-loading"><span className="spinner" /><p>Проверяем сессию…</p></div>;
  return user ? <Dashboard /> : <AuthPage />;
}
