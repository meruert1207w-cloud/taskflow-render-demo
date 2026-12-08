const API_URL = import.meta.env.VITE_API_URL || "";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function request(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new ApiError("Не удалось связаться с сервером. Проверьте, запущен ли API.", 0);
  }
  if (response.status === 401) {
    window.dispatchEvent(new Event("taskflow:unauthorized"));
  }
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const detail = data?.detail;
    const message = Array.isArray(detail)
      ? detail.map((item) => item.msg).join(". ")
      : detail || "Произошла ошибка. Попробуйте ещё раз.";
    throw new ApiError(message, response.status);
  }
  if (response.status === 204) return null;
  return response.json();
}

export const authApi = {
  login: (data) => request("/api/auth/login", { method: "POST", body: JSON.stringify(data) }),
  register: (data) => request("/api/auth/register", { method: "POST", body: JSON.stringify(data) }),
  me: (token) => request("/api/auth/me", { token }),
};

export const taskApi = {
  list: (token, filters) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== "" && value !== null && value !== undefined) params.set(key, value);
    });
    const query = params.toString();
    return request(`/api/tasks${query ? `?${query}` : ""}`, { token });
  },
  create: (token, data) => request("/api/tasks", { token, method: "POST", body: JSON.stringify(data) }),
  update: (token, id, data) => request(`/api/tasks/${id}`, { token, method: "PATCH", body: JSON.stringify(data) }),
  remove: (token, id) => request(`/api/tasks/${id}`, { token, method: "DELETE" }),
  history: (token, id) => request(`/api/tasks/${id}/history`, { token }),
  categories: (token) => request("/api/categories", { token }),
  createCategory: (token, data) => request("/api/categories", { token, method: "POST", body: JSON.stringify(data) }),
  removeCategory: (token, id) => request(`/api/categories/${id}`, { token, method: "DELETE" }),
  stats: (token) => request("/api/stats", { token }),
};
