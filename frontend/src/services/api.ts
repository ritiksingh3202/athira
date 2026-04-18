const API_BASE = import.meta.env.VITE_API_BASE ?? "";

export type Role = "student" | "tutor";

export type User = {
  id: number;
  email: string;
  full_name: string;
  role: Role;
};

export type Session = {
  id: string;
  student_id: number;
  tutor_id: number | null;
  status: "pending" | "active" | "completed" | string;
  scheduled_time: string;
  activated_at?: string | null;
  student_name?: string | null;
  tutor_name?: string | null;
};

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
    this.detail = detail;
  }
}

function authHeader(token: string | null) {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { detail?: unknown };
    if (typeof data.detail === "string") return data.detail;
    if (Array.isArray(data.detail)) return data.detail.map((d) => JSON.stringify(d)).join(", ");
    return res.statusText || "Request failed";
  } catch {
    return res.statusText || "Request failed";
  }
}

async function request<T>(path: string, init: RequestInit & { token?: string | null } = {}): Promise<T> {
  const { token, ...rest } = init;
  const headers = new Headers(rest.headers);
  if (rest.body && !(rest.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const h = authHeader(token ?? null);
  for (const [k, v] of Object.entries(h)) headers.set(k, v);

  const res = await fetch(`${API_BASE}${path}`, { ...rest, headers });
  if (!res.ok) throw new ApiError(res.status, await parseError(res));
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  register: (body: { email: string; password: string; full_name: string; role: Role }) =>
    request<{ access_token: string; token_type: string }>("/api/auth/register", { method: "POST", body: JSON.stringify(body) }),

  login: (body: { email: string; password: string }) =>
    request<{ access_token: string; token_type: string }>("/api/auth/login", { method: "POST", body: JSON.stringify(body) }),

  me: (token: string) => request<User>("/api/auth/me", { token }),

  requestSession: (token: string, scheduled_time: string) =>
    request<Session>("/api/sessions/request", { method: "POST", token, body: JSON.stringify({ scheduled_time }) }),

  mySessions: (token: string) => request<Session[]>("/api/sessions/mine", { token }),

  pendingRequests: (token: string) => request<Session[]>("/api/sessions/requests/pending", { token }),

  acceptSession: (token: string, sessionId: string) =>
    request<Session>(`/api/sessions/${sessionId}/accept`, { method: "POST", token }),

  getSession: (token: string, sessionId: string) => request<Session>(`/api/sessions/${sessionId}`, { token }),

  execute: (token: string, body: { code: string; session_id?: string }) =>
    request<{ stdout: string; stderr: string; exit_code: number; timed_out: boolean }>("/api/execute", {
      method: "POST",
      token,
      body: JSON.stringify(body),
    }),

  saveWorkspaceSnapshot: (token: string, sessionId: string, snapshot: { code: string; graph: unknown; output: string }) =>
    request<{ ok: boolean }>(`/api/sessions/${sessionId}/workspace-snapshot`, {
      method: "POST",
      token,
      body: JSON.stringify(snapshot),
    }),
};

export function wsSessionUrl(sessionId: string, token: string) {
  const tokenQ = encodeURIComponent(token);
  if (!API_BASE) {
    const proto = window.location.protocol === "https:" ? "wss" : "ws";
    return `${proto}://${window.location.host}/ws/sessions/${sessionId}?token=${tokenQ}`;
  }
  const base = API_BASE.replace(/\/$/, "");
  const u = new URL(base);
  u.protocol = u.protocol === "https:" ? "wss:" : "ws:";
  u.pathname = `/ws/sessions/${sessionId}`;
  u.search = `token=${tokenQ}`;
  return u.toString();
}
