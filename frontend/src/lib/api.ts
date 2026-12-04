export interface AdminUser {
  username: string;
  role: string;
  authenticated: boolean;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (typeof data?.detail === "string") {
        message = data.detail;
      }
    } catch {
      // ignore json parse error
    }
    throw new ApiError(message, res.status);
  }

  return (await res.json()) as T;
}

export const api = {
  me: () => request<AdminUser>("/api/auth/me"),
  login: (username: string, password: string, remember_me: boolean) =>
    request<{ authenticated: boolean; user: { username: string; role: string } }>(
      "/api/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ username, password, remember_me }),
      }
    ),
  logout: () =>
    request<{ authenticated: boolean }>("/api/auth/logout", {
      method: "POST",
    }),
  overview: () => request<any>("/api/overview"),
  infrastructure: () => request<any>("/api/infrastructure"),
  monitoring: (range: string) => request<any>(`/api/monitoring?range=${encodeURIComponent(range)}`),
  incidents: () => request<any>("/api/incidents"),
  acknowledgeIncident: (id: string) =>
    request<any>(`/api/incidents/${encodeURIComponent(id)}/acknowledge`, {
      method: "POST",
    }),
  resolveIncident: (id: string, resolution_notes: string, post_incident_review?: string) =>
    request<any>(`/api/incidents/${encodeURIComponent(id)}/resolve`, {
      method: "POST",
      body: JSON.stringify({ resolution_notes, post_incident_review }),
    }),
  automation: () => request<any>("/api/automation"),
  executeAutomation: (workflow_id: string) =>
    request<any>("/api/automation/execute", {
      method: "POST",
      body: JSON.stringify({ workflow_id }),
    }),
  reports: () => request<any>("/api/reports"),
};
