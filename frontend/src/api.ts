import type {
  AuthConfig,
  BatchEnriched,
  Branch,
  CopilotResponse,
  DashboardAnalytics,
  DispenseResult,
  ForecastResponse,
  Medicine,
  PublicImpactResponse,
  TransferRecommendation,
  User,
} from "./types";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "";

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    ...(init.headers as Record<string, string> | undefined),
  };
  if (!(init.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      credentials: "include",
      headers,
    });
  } catch {
    // Retry once in case Render Free tier was waking from sleep
    await new Promise((r) => setTimeout(r, 1500));
    try {
      res = await fetch(`${BASE}${path}`, {
        ...init,
        credentials: "include",
        headers,
      });
    } catch {
      throw new Error(
        "Unable to reach the MediCycle backend server. If on Render, wait ~15s for the free instance to wake and retry; if local, ensure uvicorn is running in your own terminal."
      );
    }
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) message = String(data.detail);
    } catch {
      // ignore non-json
    }
    throw new Error(message);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export const api = {
  getAuthConfig: () => apiFetch<AuthConfig>("/api/auth/config"),
  googleLogin: (credential: string) =>
    apiFetch<User>("/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential }),
    }),
  getMe: () => apiFetch<User>("/api/auth/me"),
  logout: () => apiFetch<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
  listUsers: () => apiFetch<User[]>("/api/auth/users"),
  updateUserRole: (userId: number, role: string, branch_id: number | null) =>
    apiFetch<User>(`/api/auth/users/${userId}`, {
      method: "PATCH",
      body: JSON.stringify({ role, branch_id }),
    }),

  getPublicImpact: () => apiFetch<PublicImpactResponse>("/api/analytics/public-impact"),
  getDashboard: () => apiFetch<DashboardAnalytics>("/api/analytics/dashboard"),
  getForecast: (medicineId: number, branchId: number) =>
    apiFetch<ForecastResponse>(
      `/api/analytics/forecast?medicine_id=${medicineId}&branch_id=${branchId}`
    ),

  getBranches: () => apiFetch<Branch[]>("/api/branches"),
  getMedicines: () => apiFetch<Medicine[]>("/api/medicines"),
  getBatches: (params?: {
    branch_id?: number;
    category?: string;
    risk_tier?: string;
    search?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.branch_id) qs.set("branch_id", String(params.branch_id));
    if (params?.category) qs.set("category", params.category);
    if (params?.risk_tier) qs.set("risk_tier", params.risk_tier);
    if (params?.search) qs.set("search", params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<BatchEnriched[]>(`/api/batches${suffix}`);
  },
  createBatch: (payload: Record<string, unknown>) =>
    apiFetch<BatchEnriched>("/api/batches", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateBatch: (batchId: number, payload: Record<string, unknown>) =>
    apiFetch<BatchEnriched>(`/api/batches/${batchId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteBatch: (batchId: number) =>
    apiFetch<void>(`/api/batches/${batchId}`, { method: "DELETE" }),
  dispenseFefo: (payload: {
    medicine_id: number;
    branch_id: number;
    quantity: number;
    note?: string;
  }) =>
    apiFetch<DispenseResult>("/api/dispense", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  importCsv: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return apiFetch<{ imported: number; errors: string[] }>("/api/batches/import-csv", {
      method: "POST",
      body: fd,
    });
  },
  exportCsv: async () => {
    const res = await fetch(`${BASE}/api/batches/export-csv`, {
      credentials: "include",
    });
    if (!res.ok) {
      throw new Error(`Export failed (${res.status})`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "medicycle_inventory_report.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  getTransfers: () =>
    apiFetch<{
      recommended: TransferRecommendation[];
      history: TransferRecommendation[];
    }>("/api/transfers"),
  executeTransfer: (rec: TransferRecommendation) =>
    apiFetch<TransferRecommendation>("/api/transfers/execute", {
      method: "POST",
      body: JSON.stringify(rec),
    }),
  queryCopilot: (question: string) =>
    apiFetch<CopilotResponse>("/api/copilot/query", {
      method: "POST",
      body: JSON.stringify({ question }),
    }),
};
