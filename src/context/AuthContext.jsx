import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authApi } from "../api/client";

const AuthContext = createContext(null);
const TOKEN_KEY = "taskflow.accessToken";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setChecking(false);
  }, []);

  useEffect(() => {
    if (!token) {
      setChecking(false);
      return;
    }
    let active = true;
    authApi.me(token)
      .then((profile) => { if (active) setUser(profile); })
      .catch(() => { if (active) logout(); })
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [token, logout]);

  useEffect(() => {
    window.addEventListener("taskflow:unauthorized", logout);
    return () => window.removeEventListener("taskflow:unauthorized", logout);
  }, [logout]);

  const authenticate = useCallback(async (action, data) => {
    const result = await authApi[action](data);
    localStorage.setItem(TOKEN_KEY, result.access_token);
    setToken(result.access_token);
    setUser(result.user);
    return result.user;
  }, []);

  const value = useMemo(() => ({
    token,
    user,
    checking,
    login: (data) => authenticate("login", data),
    register: (data) => authenticate("register", data),
    logout,
  }), [token, user, checking, authenticate, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
