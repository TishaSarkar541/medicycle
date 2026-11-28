import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRightLeft,
  Bot,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  GitBranch,
  Layers,
  LogOut,
  PackagePlus,
  Pencil,
  RefreshCw,
  Search,
  Send,
  Shield,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../api";
import type {
  AuthConfig,
  BatchEnriched,
  Branch,
  CopilotResponse,
  DashboardAnalytics,
  DispenseResult,
  ForecastResponse,
  Medicine,
  TransferRecommendation,
  User,
} from "../types";
import { GoogleAuthCard } from "./GoogleAuthModal";

type TabId =
  | "overview"
  | "inventory"
  | "forecast"
  | "transfers"
  | "copilot"
  | "users";

interface Props {
  user: User | null;
  authConfig: AuthConfig | null;
  onUserChange: (u: User | null) => void;
  onBackHome: () => void;
  onDataMutated: () => void;
}

export function DashboardApp({
  user,
  authConfig,
  onUserChange,
  onBackHome,
  onDataMutated,
}: Props) {
  const [tab, setTab] = useState<TabId>("overview");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<DashboardAnalytics | null>(null);
  const [batches, setBatches] = useState<BatchEnriched[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [transfers, setTransfers] = useState<{
    recommended: TransferRecommendation[];
    history: TransferRecommendation[];
  }>({ recommended: [], history: [] });
  const [usersList, setUsersList] = useState<User[]>([]);

  // Filters for Inventory
  const [search, setSearch] = useState("");
  const [filterBranch, setFilterBranch] = useState<string>("");
  const [filterRisk, setFilterRisk] = useState<string>("");
  const [filterCategory, setFilterCategory] = useState<string>("");

  // ML Forecaster selector
  const [fcMedId, setFcMedId] = useState<number>(1);
  const [fcBranchId, setFcBranchId] = useState<number>(1);
  const [forecastData, setForecastData] = useState<ForecastResponse | null>(null);

  // Copilot
  const [copilotInput, setCopilotInput] = useState("");
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [copilotMessages, setCopilotMessages] = useState<
    Array<{ role: "user" | "assistant"; text: string; meta?: CopilotResponse }>
  >([]);

  // Modals
  const [showAddBatch, setShowAddBatch] = useState(false);
  const [showDispense, setShowDispense] = useState(false);
  const [editingBatch, setEditingBatch] = useState<BatchEnriched | null>(null);
  const [dispenseResult, setDispenseResult] = useState<DispenseResult | null>(null);

  // Forms
  const [batchForm, setBatchForm] = useState({
    medicine_id: "",
    sku: "",
    medicine_name: "",
    category: "Antibiotics",
    storage_condition: "Ambient (15-25°C)",
    is_otc: false,
    branch_id: "1",
    batch_number: "",
    initial_quantity: "100",
    unit_cost: "12.50",
    manufacture_date: new Date().toISOString().slice(0, 10),
    expiry_date: new Date(Date.now() + 90 * 86400_000).toISOString().slice(0, 10),
  });

  const [dispenseForm, setDispenseForm] = useState({
    medicine_id: "1",
    branch_id: "1",
    quantity: "10",
    note: "Clinic prescription dispensing",
  });

  const [editForm, setEditForm] = useState({
    current_quantity: "",
    unit_cost: "",
    status: "Active",
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [dash, br, meds, bt, tr] = await Promise.all([
        api.getDashboard(),
        api.getBranches(),
        api.getMedicines(),
        api.getBatches(),
        api.getTransfers(),
      ]);
      setDashboard(dash);
      setBranches(br);
      setMedicines(meds);
      setBatches(bt);
      setTransfers(tr);
      if (meds.length > 0 && !meds.some((m) => m.id === fcMedId)) {
        setFcMedId(meds[0].id);
      }
      if (br.length > 0 && !br.some((b) => b.id === fcBranchId)) {
        setFcBranchId(br[0].id);
      }
      if (user.role === "Admin") {
        const u = await api.listUsers();
        setUsersList(u);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, [user, fcMedId, fcBranchId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!user || tab !== "forecast") return;
    api
      .getForecast(fcMedId, fcBranchId)
      .then(setForecastData)
      .catch((err) => setError(err.message));
  }, [user, tab, fcMedId, fcBranchId]);

  const handleLogout = async () => {
    await api.logout();
    onUserChange(null);
  };

  const handleAddBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        branch_id: Number(batchForm.branch_id),
        batch_number: batchForm.batch_number,
        initial_quantity: Number(batchForm.initial_quantity),
        unit_cost: Number(batchForm.unit_cost),
        manufacture_date: batchForm.manufacture_date,
        expiry_date: batchForm.expiry_date,
      };
      if (batchForm.medicine_id) {
        payload.medicine_id = Number(batchForm.medicine_id);
      } else {
        payload.sku = batchForm.sku;
        payload.medicine_name = batchForm.medicine_name;
        payload.category = batchForm.category;
        payload.storage_condition = batchForm.storage_condition;
        payload.is_otc = batchForm.is_otc;
      }
      await api.createBatch(payload);
      setShowAddBatch(false);
      notify("Batch added and ML risk scores recalculated.");
      await loadAll();
      onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add batch.");
    }
  };

  const handleDispense = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await api.dispenseFefo({
        medicine_id: Number(dispenseForm.medicine_id),
        branch_id: Number(dispenseForm.branch_id),
        quantity: Number(dispenseForm.quantity),
        note: dispenseForm.note,
      });
      setDispenseResult(res);
      notify(`Dispensed ${res.total_dispensed} units via strict FEFO.`);
      await loadAll();
      onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to dispense.");
    }
  };

  const handleEditBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBatch) return;
    try {
      await api.updateBatch(editingBatch.id, {
        current_quantity: Number(editForm.current_quantity),
        unit_cost: Number(editForm.unit_cost),
        status: editForm.status,
      });
      setEditingBatch(null);
      notify("Batch updated.");
      await loadAll();
      onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update batch.");
    }
  };

  const handleDeleteBatch = async (id: number) => {
    if (!confirm("Delete this batch permanently?")) return;
    try {
      await api.deleteBatch(id);
      notify("Batch deleted.");
      await loadAll();
      onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await api.importCsv(file);
      notify(
        `CSV import complete: ${res.imported} batches added (${res.errors.length} errors).`
      );
      await loadAll();
      onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "CSV upload failed.");
    } finally {
      e.target.value = "";
    }
  };

  const handleExecuteTransfer = async (rec: TransferRecommendation) => {
    try {
      const done = await api.executeTransfer(rec);
      notify(
        `Executed transfer: ${done.quantity} units of ${done.medicine_name} to ${done.target_branch_name} (saved $${done.estimated_savings}).`
      );
      await loadAll();
      onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transfer failed.");
    }
  };

  const askCopilot = async (question: string) => {
    if (!question.trim()) return;
    setCopilotMessages((prev) => [...prev, { role: "user", text: question }]);
    setCopilotInput("");
    setCopilotLoading(true);
    try {
      const res = await api.queryCopilot(question);
      setCopilotMessages((prev) => [
        ...prev,
        { role: "assistant", text: res.answer, meta: res },
      ]);
    } catch (err) {
      setCopilotMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: err instanceof Error ? err.message : "Copilot query failed.",
        },
      ]);
    } finally {
      setCopilotLoading(false);
    }
  };

  // Unauthenticated gate inside Console
  if (!user) {
    return (
      <div className="hero-radial min-h-screen px-4 py-10">
        <div className="mx-auto max-w-4xl">
          <button
            onClick={onBackHome}
            className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            <ArrowLeft className="h-4 w-4" /> Back to MediCycle Home
          </button>
          <GoogleAuthCard
            authConfig={authConfig}
            onSuccess={onUserChange}
            onClose={onBackHome}
            inline
          />
        </div>
      </div>
    );
  }

  const filteredBatches = batches.filter((b) => {
    if (filterBranch && String(b.branch_id) !== filterBranch) return false;
    if (filterRisk && b.risk_tier !== filterRisk) return false;
    if (filterCategory && b.category !== filterCategory) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        b.medicine_name.toLowerCase().includes(q) ||
        b.sku.toLowerCase().includes(q) ||
        b.batch_number.toLowerCase().includes(q) ||
        b.branch_name.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const categories = Array.from(new Set(batches.map((b) => b.category)));

  const riskBadgeClass = (tier: string) => {
    if (tier === "High Risk" || tier === "Expired")
      return "bg-rose-100 text-rose-700 border-rose-200";
    if (tier === "Watch") return "bg-amber-100 text-amber-800 border-amber-200";
    if (tier === "Depleted") return "bg-slate-100 text-slate-500 border-slate-200";
    return "bg-emerald-100 text-emerald-700 border-emerald-200";
  };

  const canMutate = user.role === "Admin" || user.role === "Pharmacist";

  const combinedForecastChart = forecastData
    ? [
        ...forecastData.history_series.map((h) => ({
          date: h.date.slice(5),
          actual: h.actual_demand,
          predicted: null as number | null,
        })),
        ...forecastData.forecast_series.map((f) => ({
          date: f.date.slice(5),
          actual: null as number | null,
          predicted: f.predicted_demand,
        })),
      ]
    : [];

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-[#07162B] text-white shadow-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={onBackHome}
              className="rounded-xl bg-white/10 p-2 text-slate-200 hover:bg-white/20"
              title="Back to Landing Page"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-sky-400" />
              <span className="font-bold tracking-wide">MEDICYCLE</span>
              <span className="hidden rounded-full bg-blue-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300 sm:inline">
                AI Console
              </span>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
            {(
              [
                ["overview", "Overview", Sparkles],
                ["inventory", "Inventory & FEFO", Layers],
                ["forecast", "ML Forecaster", TrendingUp],
                ["transfers", "Redistribution LP", GitBranch],
                ["copilot", "AI Copilot", Bot],
                ...(user.role === "Admin"
                  ? ([["users", "Users & RBAC", Shield]] as const)
                  : []),
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
                  tab === id
                    ? "bg-blue-600 text-white shadow"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          {/* User Info */}
          <div className="flex items-center gap-3">
            <button
              onClick={loadAll}
              className="rounded-full bg-white/10 p-2 text-slate-200 hover:bg-white/20"
              title="Refresh live data"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <div className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1">
              {user.avatar_url && (
                <img
                  src={user.avatar_url}
                  alt={user.name}
                  className="h-6 w-6 rounded-full"
                />
              )}
              <div className="text-left leading-tight">
                <p className="text-xs font-semibold">{user.name}</p>
                <p className="text-[10px] text-sky-300">{user.role}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="rounded-full bg-white/10 p-2 text-slate-300 hover:bg-rose-500/20 hover:text-rose-200"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {toast && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 shadow-sm">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{toast}</span>
          </div>
        )}
        {error && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {tab === "overview" && dashboard && (
          <div className="space-y-6">
            {/* Live KPIs */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: "Total Active Inventory",
                  value: `$${dashboard.kpis.total_inventory_value.toLocaleString()}`,
                  sub: `${dashboard.kpis.active_batches} batches • ${dashboard.kpis.total_units.toLocaleString()} units`,
                },
                {
                  label: "Projected Waste Exposure",
                  value: `$${dashboard.kpis.projected_waste_value.toLocaleString()}`,
                  sub: `${dashboard.kpis.high_risk_batches} High Risk • ${dashboard.kpis.watch_batches} Watch`,
                  warn: dashboard.kpis.high_risk_batches > 0,
                },
                {
                  label: "Waste Prevented & LP Opportunity",
                  value: `$${(
                    dashboard.kpis.realized_savings +
                    dashboard.kpis.potential_lp_savings
                  ).toLocaleString()}`,
                  sub: `$${dashboard.kpis.realized_savings.toLocaleString()} realized • $${dashboard.kpis.potential_lp_savings.toLocaleString()} LP pending`,
                  good: true,
                },
                {
                  label: "ML Forecast & Stock Alerts",
                  value: `${dashboard.kpis.forecast_accuracy_pct}%`,
                  sub: `${dashboard.kpis.reorder_alerts_count} branches below safety stock`,
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <p className="text-xs font-semibold text-slate-500">{kpi.label}</p>
                  <p
                    className={`mt-2 text-2xl font-extrabold ${
                      kpi.warn
                        ? "text-rose-600"
                        : kpi.good
                        ? "text-emerald-600"
                        : "text-slate-900"
                    }`}
                  >
                    {kpi.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{kpi.sub}</p>
                </div>
              ))}
            </div>

            {/* Charts Grid */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900">
                  Expiry Horizon Timeline (Units &amp; Value)
                </h3>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dashboard.expiry_horizon}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="window" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="units" name="Units" fill="#2563EB" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900">
                  Waste Risk Exposure by Medicine Category ($)
                </h3>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dashboard.waste_by_category}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Bar
                        dataKey="active_value"
                        name="Active Value ($)"
                        fill="#0EA5E9"
                        radius={[6, 6, 0, 0]}
                      />
                      <Bar
                        dataKey="projected_waste_value"
                        name="Projected Waste ($)"
                        fill="#F43F5E"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900">
                  Network Predicted vs. Actual Daily Demand
                </h3>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={dashboard.demand_curve}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 10 }}
                        tickFormatter={(v) => String(v).slice(5)}
                      />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="actual" name="Actual Dispensed" fill="#93C5FD" />
                      <Line
                        type="monotone"
                        dataKey="predicted"
                        name="ML Predicted"
                        stroke="#0F172A"
                        strokeWidth={2}
                        dot={false}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900">
                  Cumulative Savings Recovered ($)
                </h3>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={dashboard.savings_timeline}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="cumulative_savings"
                        name="Savings ($)"
                        stroke="#10B981"
                        fill="#A7F3D0"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Reorder Alerts + Audit Logs */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-sm font-bold text-slate-900">
                  Automated Safety-Stock Reorder Alerts
                </h3>
                {dashboard.reorder_alerts.length === 0 ? (
                  <p className="text-xs text-slate-500">All branches above safety stock.</p>
                ) : (
                  <div className="space-y-2.5 max-h-64 overflow-y-auto">
                    {dashboard.reorder_alerts.map((a, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-slate-900">{a.medicine_name}</p>
                          <p className="text-slate-600">
                            {a.branch_name} • {a.current_stock} left ({a.days_of_cover}d
                            cover)
                          </p>
                        </div>
                        <span className="rounded-full bg-amber-600 px-3 py-1 font-semibold text-white">
                          Order +{a.recommended_order_qty}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-sm font-bold text-slate-900">
                  Live Compliance &amp; Audit Trail
                </h3>
                <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
                  {dashboard.recent_audits.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-xl border border-slate-100 bg-slate-50 p-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-blue-700">{a.action}</span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(a.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-700">{a.details}</p>
                      <p className="text-[10px] text-slate-400">Actor: {a.actor_email}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: INVENTORY & FEFO */}
        {tab === "inventory" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search medicine, SKU, batch..."
                    className="rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <select
                  value={filterBranch}
                  onChange={(e) => setFilterBranch(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="">All Branches</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={filterRisk}
                  onChange={(e) => setFilterRisk(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="">All Risk Tiers</option>
                  <option value="High Risk">High Risk</option>
                  <option value="Watch">Watch</option>
                  <option value="Safe">Safe</option>
                  <option value="Expired">Expired</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    setDispenseResult(null);
                    setShowDispense(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <ArrowRightLeft className="h-3.5 w-3.5" /> Dispense (FEFO)
                </button>
                <button
                  onClick={() => setShowAddBatch(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  <PackagePlus className="h-3.5 w-3.5" /> Add Batch
                </button>
                {canMutate && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5" /> Import CSV
                    <input
                      type="file"
                      accept=".csv"
                      onChange={handleCsvUpload}
                      className="hidden"
                    />
                  </label>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await api.exportCsv();
                    } catch (err) {
                      setError(
                        err instanceof Error ? err.message : "CSV export failed."
                      );
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </button>
              </div>
            </div>

            {/* Batches Table */}
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Medicine / Batch</th>
                    <th className="px-4 py-3">Branch</th>
                    <th className="px-4 py-3">Qty / Value</th>
                    <th className="px-4 py-3">Expiry</th>
                    <th className="px-4 py-3">ML Burn / Waste</th>
                    <th className="px-4 py-3">Risk Score</th>
                    <th className="px-4 py-3">AI Recommendation</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBatches.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{b.medicine_name}</p>
                        <p className="text-[11px] text-slate-500">
                          {b.batch_number} • {b.category}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{b.branch_name}</p>
                        <p className="text-[11px] text-slate-400">{b.branch_code}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">
                          {b.current_quantity} units
                        </p>
                        <p className="text-[11px] text-slate-500">
                          ${b.total_value.toLocaleString()}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{b.expiry_date}</p>
                        <p className="text-[11px] text-slate-500">
                          {b.days_to_expiry} days left
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">
                          {b.predicted_daily_demand}/day
                        </p>
                        <p className="text-[11px] text-rose-600">
                          Waste: {b.projected_waste_units} (${b.projected_waste_value})
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${riskBadgeClass(
                            b.risk_tier
                          )}`}
                        >
                          {b.risk_tier} ({b.risk_score})
                        </span>
                        {b.suggested_markdown_pct > 0 && (
                          <span className="mt-1 block text-[10px] font-semibold text-indigo-600">
                            OTC Markdown: {b.suggested_markdown_pct}% off
                          </span>
                        )}
                      </td>
                      <td className="max-w-xs px-4 py-3 text-[11px] text-slate-600">
                        {b.recommended_action}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1">
                          {canMutate && (
                            <button
                              onClick={() => {
                                setEditingBatch(b);
                                setEditForm({
                                  current_quantity: String(b.current_quantity),
                                  unit_cost: String(b.unit_cost),
                                  status: b.status,
                                });
                              }}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                              title="Edit Batch"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {user.role === "Admin" && (
                            <button
                              onClick={() => handleDeleteBatch(b.id)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete Batch"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: ML FORECASTER */}
        {tab === "forecast" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Ridge Regression Time-Series Forecaster
                </h2>
                <p className="text-xs text-slate-500">
                  Trained dynamically on 90 days of dispensing logs using rolling averages &amp;
                  day-of-week seasonality.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <select
                  value={fcMedId}
                  onChange={(e) => setFcMedId(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium"
                >
                  {medicines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.sku})
                    </option>
                  ))}
                </select>
                <select
                  value={fcBranchId}
                  onChange={(e) => setFcBranchId(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {forecastData && (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-xs text-slate-500">Predicted Daily Velocity</p>
                    <p className="mt-1 text-2xl font-extrabold text-blue-600">
                      {forecastData.predicted_daily_demand} units/day
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-xs text-slate-500">Out-of-Sample Accuracy</p>
                    <p className="mt-1 text-2xl font-extrabold text-emerald-600">
                      {forecastData.accuracy_pct}%
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-xs text-slate-500">Demand Trend</p>
                    <p className="mt-1 text-2xl font-extrabold capitalize text-slate-900">
                      {forecastData.trend_direction}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900">
                    30-Day Actual History + 14-Day Ridge Forecast
                  </h3>
                  <div className="mt-4 h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={combinedForecastChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="actual" name="Historical Dispensed" fill="#60A5FA" />
                        <Line
                          type="monotone"
                          dataKey="predicted"
                          name="14-Day ML Forecast"
                          stroke="#10B981"
                          strokeWidth={3}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 4: REDISTRIBUTION LP */}
        {tab === "transfers" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    SciPy Linear-Programming Transfer Recommendations
                  </h2>
                  <p className="text-xs text-slate-500">
                    Matches surplus near-expiry batches with clinics that will consume them before
                    expiry, maximizing net value saved minus distance transport cost.
                  </p>
                </div>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                  {transfers.recommended.length} Optimal Routes Found
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {transfers.recommended.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                    No surplus redistribution needed right now.
                  </p>
                ) : (
                  transfers.recommended.map((rec, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {rec.medicine_name}
                          </span>
                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                            Batch {rec.batch_number} • Exp {rec.expiry_date}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-blue-700">
                          {rec.source_branch_name} → {rec.target_branch_name} •{" "}
                          {rec.quantity} units ({rec.distance_km} km)
                        </p>
                        <p className="text-xs text-slate-600">{rec.ai_rationale}</p>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <div className="text-right">
                          <span className="block text-base font-extrabold text-emerald-600">
                            +${rec.estimated_savings.toLocaleString()}
                          </span>
                          <span className="text-[11px] text-slate-500">Net Savings</span>
                        </div>
                        {canMutate && (
                          <button
                            onClick={() => handleExecuteTransfer(rec)}
                            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 shadow-sm"
                          >
                            Approve &amp; Execute
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-sm font-bold text-slate-900">
                Executed Transfer Audit History
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Medicine</th>
                      <th className="px-3 py-2">Route</th>
                      <th className="px-3 py-2">Qty</th>
                      <th className="px-3 py-2">Savings</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {transfers.history.map((h) => (
                      <tr key={h.id}>
                        <td className="px-3 py-2.5 font-semibold">{h.medicine_name}</td>
                        <td className="px-3 py-2.5 text-slate-600">
                          {h.source_branch_name} → {h.target_branch_name}
                        </td>
                        <td className="px-3 py-2.5">{h.quantity}</td>
                        <td className="px-3 py-2.5 font-bold text-emerald-600">
                          ${h.estimated_savings.toLocaleString()}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            {h.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: AI COPILOT */}
        {tab === "copilot" && (
          <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  MediCycle AI Inventory Copilot
                </h2>
                <p className="text-xs text-slate-500">
                  Queries live SQLAlchemy database &amp; scikit-learn/SciPy outputs in real time.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {[
                "Which batches will expire unused in 30 days?",
                "What should we transfer from Central Pharmacy Hub?",
                "Which medicines need urgent reorder?",
                "Give me an executive network summary.",
              ].map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => askCopilot(prompt)}
                  className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <div className="mt-5 h-96 space-y-4 overflow-y-auto rounded-2xl border border-slate-100 bg-slate-50 p-4">
              {copilotMessages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-400">
                  <FileSpreadsheet className="mb-2 h-8 w-8 text-slate-300" />
                  Ask a question above or type your own query below.
                </div>
              ) : (
                copilotMessages.map((msg, i) => (
                  <div
                    key={i}
                    className={`rounded-2xl p-4 text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "ml-auto max-w-lg bg-blue-600 text-white"
                        : "mr-auto max-w-2xl border border-slate-200 bg-white text-slate-800 shadow-sm"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                    {msg.meta && (
                      <p className="mt-2 border-t border-slate-100 pt-2 text-[10px] text-slate-400">
                        Engine: {msg.meta.engine}
                      </p>
                    )}
                  </div>
                ))
              )}
              {copilotLoading && (
                <p className="text-xs text-blue-600 animate-pulse">
                  Analyzing live batches and ML forecasts...
                </p>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                askCopilot(copilotInput);
              }}
              className="mt-4 flex gap-2"
            >
              <input
                value={copilotInput}
                onChange={(e) => setCopilotInput(e.target.value)}
                placeholder="Ask about expiry risk, branch transfers, or stockouts..."
                className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={copilotLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
              >
                <Send className="h-4 w-4" /> Ask
              </button>
            </form>
          </div>
        )}

        {/* TAB 6: USERS & RBAC */}
        {tab === "users" && user.role === "Admin" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">
              Google OAuth Users &amp; Role-Based Access Control
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Assign roles (Admin, Pharmacist, Partner Clinic) and home branches.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Assigned Branch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usersList.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3 font-semibold">{u.name}</td>
                      <td className="px-4 py-3 text-slate-600">{u.email}</td>
                      <td className="px-4 py-3">
                        <select
                          value={u.role}
                          onChange={async (e) => {
                            await api.updateUserRole(u.id, e.target.value, u.branch_id ?? null);
                            notify(`Updated ${u.email} role to ${e.target.value}`);
                            loadAll();
                          }}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                        >
                          <option value="Admin">Admin</option>
                          <option value="Pharmacist">Pharmacist</option>
                          <option value="Partner Clinic">Partner Clinic</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={u.branch_id ?? ""}
                          onChange={async (e) => {
                            const brId = e.target.value ? Number(e.target.value) : null;
                            await api.updateUserRole(u.id, u.role, brId);
                            notify(`Updated ${u.email} assigned branch.`);
                            loadAll();
                          }}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                        >
                          <option value="">All Branches</option>
                          {branches.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* ADD BATCH MODAL */}
      {showAddBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleAddBatch}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-3"
          >
            <h3 className="text-base font-bold text-slate-900">Add Medicine Batch</h3>
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-600">
                  Existing Medicine (or leave blank to register new SKU)
                </label>
                <select
                  value={batchForm.medicine_id}
                  onChange={(e) =>
                    setBatchForm({ ...batchForm, medicine_id: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                >
                  <option value="">-- Register New Medicine SKU --</option>
                  {medicines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.sku})
                    </option>
                  ))}
                </select>
              </div>
              {!batchForm.medicine_id && (
                <>
                  <input
                    required
                    placeholder="SKU (e.g. MED-NEW-901)"
                    value={batchForm.sku}
                    onChange={(e) => setBatchForm({ ...batchForm, sku: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2"
                  />
                  <input
                    required
                    placeholder="Medicine Name"
                    value={batchForm.medicine_name}
                    onChange={(e) =>
                      setBatchForm({ ...batchForm, medicine_name: e.target.value })
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2"
                  />
                </>
              )}
              <select
                value={batchForm.branch_id}
                onChange={(e) => setBatchForm({ ...batchForm, branch_id: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Batch Number"
                value={batchForm.batch_number}
                onChange={(e) =>
                  setBatchForm({ ...batchForm, batch_number: e.target.value })
                }
                className="rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                required
                type="number"
                min={1}
                placeholder="Quantity"
                value={batchForm.initial_quantity}
                onChange={(e) =>
                  setBatchForm({ ...batchForm, initial_quantity: e.target.value })
                }
                className="rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                required
                type="number"
                step="0.01"
                min={0.01}
                placeholder="Unit Cost ($)"
                value={batchForm.unit_cost}
                onChange={(e) => setBatchForm({ ...batchForm, unit_cost: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2"
              />
              <div>
                <label className="block text-[11px] text-slate-500">Manufacture Date</label>
                <input
                  required
                  type="date"
                  value={batchForm.manufacture_date}
                  onChange={(e) =>
                    setBatchForm({ ...batchForm, manufacture_date: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500">Expiry Date</label>
                <input
                  required
                  type="date"
                  value={batchForm.expiry_date}
                  onChange={(e) =>
                    setBatchForm({ ...batchForm, expiry_date: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddBatch(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Save Batch
              </button>
            </div>
          </form>
        </div>
      )}

      {/* FEFO DISPENSE MODAL */}
      {showDispense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleDispense}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-3 text-xs"
          >
            <h3 className="text-base font-bold text-slate-900">
              FEFO Dispensing (First-Expired, First-Out)
            </h3>
            <p className="text-slate-500">
              Backend automatically allocates from the earliest-expiring active non-expired
              batch(es) at the selected branch.
            </p>
            <select
              value={dispenseForm.medicine_id}
              onChange={(e) =>
                setDispenseForm({ ...dispenseForm, medicine_id: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            >
              {medicines.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.sku})
                </option>
              ))}
            </select>
            <select
              value={dispenseForm.branch_id}
              onChange={(e) =>
                setDispenseForm({ ...dispenseForm, branch_id: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              required
              value={dispenseForm.quantity}
              onChange={(e) =>
                setDispenseForm({ ...dispenseForm, quantity: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
              placeholder="Quantity to dispense"
            />
            {dispenseResult && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 space-y-1">
                <p className="font-bold text-emerald-800">
                  Allocated {dispenseResult.total_dispensed} units:
                </p>
                {dispenseResult.allocations.map((a) => (
                  <p key={a.batch_id} className="text-emerald-700">
                    • {a.batch_number} (exp {a.expiry_date}): took {a.quantity_taken},
                    remaining {a.remaining_in_batch}
                  </p>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDispense(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold"
              >
                Close
              </button>
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white"
              >
                Dispense Now
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT BATCH MODAL */}
      {editingBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleEditBatch}
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl space-y-3 text-xs"
          >
            <h3 className="text-base font-bold text-slate-900">
              Edit {editingBatch.batch_number}
            </h3>
            <label className="block text-slate-500">Current Quantity</label>
            <input
              type="number"
              min={0}
              required
              value={editForm.current_quantity}
              onChange={(e) =>
                setEditForm({ ...editForm, current_quantity: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
            <label className="block text-slate-500">Unit Cost ($)</label>
            <input
              type="number"
              step="0.01"
              min={0.01}
              required
              value={editForm.unit_cost}
              onChange={(e) => setEditForm({ ...editForm, unit_cost: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
            <label className="block text-slate-500">Status</label>
            <select
              value={editForm.status}
              onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            >
              <option value="Active">Active</option>
              <option value="Depleted">Depleted</option>
              <option value="Expired">Expired</option>
              <option value="Disposed">Disposed</option>
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingBatch(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white"
              >
                Update
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
