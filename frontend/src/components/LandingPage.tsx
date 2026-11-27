import {
  Activity,
  ArrowRight,
  BarChart3,
  Bot,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  GitBranch,
  Globe2,
  Layers,
  Microscope,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  ThermometerSnowflake,
  TrendingDown,
} from "lucide-react";
import { useState } from "react";
import type { PublicImpactResponse, User } from "../types";

interface Props {
  impact: PublicImpactResponse | null;
  impactLoading: boolean;
  user: User | null;
  onOpenDashboard: () => void;
  onOpenAuth: () => void;
}

const HERO_SLIDES = [
  {
    badge: "AI-Powered Pharmacy Intelligence",
    title: "Transforming Pharmacy Inventory Into Zero-Waste Care",
    subtitle:
      "Real-time Ridge regression demand forecasting, dynamic FEFO batch scoring, and linear-programming redistribution across every partner clinic.",
  },
  {
    badge: "SciPy Constrained Optimization",
    title: "Balancing Expiring Stock Across Clinical Networks",
    subtitle:
      "Automatically match near-expiry surplus batches with high-velocity clinics before waste occurs—preserving life-saving therapies and budgets.",
  },
  {
    badge: "Strict FEFO & Audit Compliance",
    title: "Precision Batch Traceability From Hub To Bedside",
    subtitle:
      "Verified Google OAuth access control, atomic FEFO dispensing, cold-chain monitoring, and an AI Copilot grounded in live database telemetry.",
  },
];

export function LandingPage({
  impact,
  impactLoading,
  user,
  onOpenDashboard,
  onOpenAuth,
}: Props) {
  const [slideIdx, setSlideIdx] = useState(0);
  const slide = HERO_SLIDES[slideIdx];
  const m = impact?.metrics;

  const formatMetric = (val?: number, prefix = "", suffix = "") => {
    if (impactLoading || val === undefined) return "—";
    return `${prefix}${val.toLocaleString()}${suffix}`;
  };

  // Map branch lat/lon into normalized SVG coordinates for the live Network Map
  const branches = impact?.branches ?? [];
  const lats = branches.map((b) => b.latitude);
  const lons = branches.map((b) => b.longitude);
  const minLat = lats.length ? Math.min(...lats) - 1.5 : 8;
  const maxLat = lats.length ? Math.max(...lats) + 1.5 : 20;
  const minLon = lons.length ? Math.min(...lons) - 1.5 : 72;
  const maxLon = lons.length ? Math.max(...lons) + 1.5 : 82;

  const project = (lat: number, lon: number) => {
    const x = 60 + ((lon - minLon) / Math.max(maxLon - minLon, 1)) * 380;
    const y = 240 - ((lat - minLat) / Math.max(maxLat - minLat, 1)) * 190;
    return { x, y };
  };

  const branchCoordMap = new Map(
    branches.map((b) => [b.name, project(b.latitude, b.longitude)])
  );

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-slate-900">
      {/* Top Utility Strip */}
      <div className="bg-[#040C18] text-slate-300 text-xs border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 sm:px-6">
          <span>Advancing Healthcare Inventory Intelligence</span>
          <span className="hidden sm:inline text-sky-300/90">
            Zero-Waste Pharmacy &amp; Clinic Network
          </span>
        </div>
      </div>

      {/* Hero Section with Floating Glassmorphic Navbar */}
      <section className="hero-radial relative overflow-hidden pb-20 pt-5 text-white">
        {/* Decorative Molecular Grid Glow */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path
                d="M 48 0 L 0 0 0 48"
                fill="none"
                stroke="rgba(148,163,184,0.18)"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>

        {/* Floating Frosted Navbar */}
        <div className="relative z-20 mx-auto max-w-7xl px-4 sm:px-6">
          <nav className="glass-nav flex items-center justify-between rounded-2xl px-4 py-3 shadow-xl sm:px-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 shadow-lg shadow-blue-500/30">
                <Activity className="h-5 w-5 text-white" />
              </div>
              <div>
                <span className="text-base font-bold tracking-tight text-white">
                  MEDICYCLE
                </span>
                <span className="block text-[10px] uppercase tracking-widest text-sky-300">
                  Biopharma AI
                </span>
              </div>
            </div>

            <div className="hidden items-center gap-7 text-sm font-medium text-slate-200 md:flex">
              <a href="#capabilities" className="hover:text-white transition">
                Capabilities
              </a>
              <a href="#solutions" className="hover:text-white transition">
                Solutions
              </a>
              <a href="#ai-engine" className="hover:text-white transition">
                AI Engine
              </a>
              <a href="#network" className="hover:text-white transition">
                Network
              </a>
              <button
                onClick={onOpenDashboard}
                className="hover:text-white transition text-sky-300 font-semibold"
              >
                Dashboard
              </button>
            </div>

            <div className="flex items-center gap-3">
              {user ? (
                <button
                  onClick={onOpenDashboard}
                  className="flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-500 transition"
                >
                  {user.avatar_url && (
                    <img
                      src={user.avatar_url}
                      alt={user.name}
                      className="h-5 w-5 rounded-full object-cover"
                    />
                  )}
                  <span>Open Console</span>
                </button>
              ) : (
                <button
                  onClick={onOpenAuth}
                  className="rounded-full bg-gradient-to-r from-blue-600 to-sky-500 px-5 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-600/30 hover:brightness-110 transition"
                >
                  Sign In with Google
                </button>
              )}
            </div>
          </nav>
        </div>

        {/* Hero Main Content + Floating Live Telemetry Cards */}
        <div className="relative z-10 mx-auto mt-14 max-w-7xl px-4 sm:px-6">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            {/* Left Floating Glass Card (Live ML Telemetry) */}
            <div className="hidden lg:col-span-3 lg:block">
              <div className="glass-card-dark rounded-2xl p-5 shadow-2xl">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                    Live FEFO Telemetry
                  </span>
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <p className="text-2xl font-bold text-white">
                  {formatMetric(m?.units_tracked)}
                </p>
                <p className="text-xs text-slate-300">Active units monitored</p>
                <div className="mt-4 space-y-2 border-t border-white/10 pt-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Active Batches</span>
                    <span className="font-semibold text-white">
                      {formatMetric(m?.active_batches)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">At-Risk Alerts</span>
                    <span className="font-semibold text-amber-300">
                      {formatMetric(m?.at_risk_batches)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Center Editorial Headline */}
            <div className="text-center lg:col-span-6">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/10 px-4 py-1 text-xs font-medium text-sky-200">
                <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                {slide.badge}
              </span>
              <h1 className="mt-5 font-serif text-4xl font-semibold leading-tight tracking-tight text-white sm:text-5xl lg:text-[54px]">
                {slide.title}
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                {slide.subtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <button
                  onClick={onOpenDashboard}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-600 to-sky-500 px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-blue-600/30 hover:brightness-110 transition"
                >
                  <span>Open Live Dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#ai-engine"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 py-3 text-sm font-semibold text-white backdrop-blur hover:bg-white/10 transition"
                >
                  Explore AI Engine
                </a>
              </div>

              {/* Carousel Indicators */}
              <div className="mt-10 flex items-center justify-center gap-2">
                {HERO_SLIDES.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSlideIdx(idx)}
                    aria-label={`Hero slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      idx === slideIdx ? "w-7 bg-sky-400" : "w-2 bg-white/30 hover:bg-white/60"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Right Floating Glass Card (LP Savings Telemetry) */}
            <div className="hidden lg:col-span-3 lg:block">
              <div className="glass-card-dark rounded-2xl p-5 shadow-2xl">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                    SciPy LP Optimizer
                  </span>
                  <GitBranch className="h-4 w-4 text-cyan-300" />
                </div>
                <p className="text-2xl font-bold text-white">
                  {formatMetric(m?.waste_prevented_value, "$")}
                </p>
                <p className="text-xs text-slate-300">
                  Realized + actionable savings
                </p>
                <div className="mt-4 space-y-2 border-t border-white/10 pt-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">ML Accuracy</span>
                    <span className="font-semibold text-emerald-300">
                      {formatMetric(m?.forecast_accuracy_pct, "", "%")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Transfer Routes</span>
                    <span className="font-semibold text-white">
                      {formatMetric(m?.active_transfer_routes)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Core Capabilities (5 White Elevated Cards) */}
      <section id="capabilities" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <h2 className="font-serif text-3xl font-semibold text-slate-900 sm:text-4xl">
            Our Core Capabilities
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">
            Every capability runs against live relational inventory and dispensing data—zero static rules.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              icon: Layers,
              title: "FEFO Batch Tracking",
              desc: "Automatic First-Expired, First-Out dispensing order across every SKU and shelf.",
            },
            {
              icon: BarChart3,
              title: "AI Demand Forecasting",
              desc: "scikit-learn Ridge time-series models trained on 90-day clinic dispensing velocity.",
            },
            {
              icon: TrendingDown,
              title: "Expiry Risk Scoring",
              desc: "Dynamic 0–100 waste probability comparing burn rate against days to expiry.",
            },
            {
              icon: GitBranch,
              title: "Clinic Redistribution",
              desc: "SciPy linear programming matches expiring surplus with high-demand branches.",
            },
            {
              icon: ClipboardCheck,
              title: "Compliance & Audit Logs",
              desc: "Google OAuth RBAC with immutable logs for every batch, dispense, and transfer.",
            },
          ].map((cap) => (
            <div
              key={cap.title}
              className="group rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition">
                <cap.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-sm font-bold text-slate-900">{cap.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">{cap.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* MediCycle Solutions (Asymmetric Bento Grid) */}
      <section id="solutions" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="text-center">
          <h2 className="font-serif text-3xl font-semibold text-slate-900 sm:text-4xl">
            MediCycle Solutions
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
            Purpose-built workflows for hospital pharmacies, vaccine hubs, and community clinics.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-12">
          <div className="md:col-span-4 rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-blue-50/70 p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
                <ThermometerSnowflake className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">
                Cold-Chain &amp; Vaccines
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                High-value biologics and 2–8°C vaccines receive elevated waste-cost weighting
                in our optimization objective so zero cold-chain doses expire unused.
              </p>
            </div>
            <div className="mt-6 rounded-xl bg-white/80 p-3 text-xs text-slate-700 border border-blue-100">
              Tracked storage tags: <strong>Cold Chain (2-8°C)</strong> &amp;{" "}
              <strong>Ambient</strong>
            </div>
          </div>

          <div className="md:col-span-8 grid gap-5 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <PackageCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-base font-bold text-slate-900">
                Near-Expiry OTC Markdowns
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Automatically flags overstocked OTC medicines approaching 45–90 days and
                calculates targeted markdown tiers (15%–30%) to accelerate sell-through.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-indigo-50/80 to-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-base font-bold text-slate-900">
                Automated Reorder Triggers
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Compares live stock cover against branch lead time plus safety stock days,
                preventing stockouts alongside expiry reduction.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-blue-50 via-white to-sky-50 p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/10 text-blue-700">
                <Building2 className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-base font-bold text-slate-900">
                Hospital &amp; Clinic Transfers
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Atomic inter-branch transfers deduct source stock and preserve exact batch
                expiry lineage at the receiving clinic in one click.
              </p>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#07162B] to-[#12315E] p-6 text-white shadow-md">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-sky-300">
                <Bot className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-base font-bold">AI Inventory Copilot</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                Ask natural-language questions about expiring batches, transfer priorities,
                and safety stock—answered directly from live SQL &amp; ML results.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Live System Impact Ribbon (Full-Width Dark Navy Band — 100% DB Driven) */}
      <section className="bg-[#07162B] py-12 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-2 gap-6 text-center md:grid-cols-3 lg:grid-cols-6">
            {[
              {
                icon: Layers,
                value: formatMetric(m?.active_batches),
                label: "Active Batches",
              },
              {
                icon: PackageCheck,
                value: formatMetric(m?.units_tracked),
                label: "Units Tracked",
              },
              {
                icon: TrendingDown,
                value: formatMetric(m?.at_risk_batches),
                label: "At-Risk Batches",
              },
              {
                icon: ShieldCheck,
                value: formatMetric(m?.waste_prevented_value, "$"),
                label: "Waste Prevented",
              },
              {
                icon: Building2,
                value: formatMetric(m?.partner_clinics),
                label: "Partner Clinics",
              },
              {
                icon: Microscope,
                value: formatMetric(m?.forecast_accuracy_pct, "", "%"),
                label: "ML Forecast Accuracy",
              },
            ].map((stat) => (
              <div key={stat.label} className="flex flex-col items-center">
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-sky-300">
                  <stat.icon className="h-5 w-5" />
                </div>
                <div className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {stat.value}
                </div>
                <div className="mt-1 text-xs text-slate-300">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Split Editorial Section: AI Forecasting & FEFO Engine */}
      <section id="ai-engine" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  Live Optimization Pipeline
                </span>
                <h4 className="text-base font-bold text-slate-900">
                  Top AI-Recommended Clinic Transfers
                </h4>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                SciPy HiGHS Solver
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {impactLoading ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  Running live LP optimizer against database...
                </p>
              ) : (impact?.top_routes ?? []).length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  All branches are currently balanced.
                </p>
              ) : (
                impact!.top_routes.map((route, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {route.medicine_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {route.source_branch_name} → {route.target_branch_name} (
                        {route.distance_km} km)
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="block text-sm font-bold text-emerald-600">
                        +${route.estimated_savings.toLocaleString()}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {route.quantity} units
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Zero Hardcoding Architecture
            </span>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-slate-900 sm:text-4xl">
              Real Machine Learning &amp; Constrained Optimization
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              Instead of brittle static expiry thresholds, MediCycle trains a regularized
              Ridge time-series model per medicine and branch using 90 days of real
              dispensing logs—capturing rolling averages, weekday seasonality, and demand
              trends.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              {[
                "Computes projected unused units by comparing predicted burn rate against days to expiry",
                "Solves a linear program (scipy.optimize.linprog) minimizing transport cost and waste loss",
                "Executes strict First-Expired, First-Out (FEFO) batch selection on every dispense",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Network Impact & Live Redistribution Map */}
      <section id="network" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-600">
              <Globe2 className="h-4 w-4" /> Multi-Branch Clinic Network
            </span>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-slate-900 sm:text-4xl">
              Live Network Impact
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              Every hub, hospital pharmacy, and community clinic node is plotted directly
              from database coordinates. Watch active batches, stock units, and optimal
              redistribution corridors update immediately as inventory changes.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              {branches.slice(0, 4).map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-600">{b.code}</span>
                    <span className="text-[11px] text-slate-400">{b.city}</span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-slate-900 truncate">
                    {b.name}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {b.total_units.toLocaleString()} units •{" "}
                    <span
                      className={
                        b.high_risk_batches > 0 ? "text-amber-600 font-semibold" : ""
                      }
                    >
                      {b.high_risk_batches} high-risk
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Live SVG Network Map */}
          <div className="rounded-3xl bg-[#07162B] p-6 text-white shadow-xl">
            <div className="mb-3 flex items-center justify-between text-xs text-slate-300">
              <span>Live Branch Nodes &amp; Transfer Corridors</span>
              <span className="text-sky-300">{branches.length} Connected Facilities</span>
            </div>
            <svg viewBox="0 0 500 280" className="w-full rounded-2xl bg-[#050F1E]/80">
              {/* Subtle latitude/longitude grid */}
              {[60, 120, 180, 240].map((y) => (
                <line
                  key={y}
                  x1="20"
                  y1={y}
                  x2="480"
                  y2={y}
                  stroke="rgba(148,163,184,0.1)"
                  strokeDasharray="4 4"
                />
              ))}
              {/* Transfer arcs */}
              {(impact?.top_routes ?? []).map((r, i) => {
                const p1 = branchCoordMap.get(r.source_branch_name);
                const p2 = branchCoordMap.get(r.target_branch_name);
                if (!p1 || !p2) return null;
                return (
                  <line
                    key={i}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#38BDF8"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                    opacity="0.75"
                  />
                );
              })}
              {/* Branch nodes */}
              {branches.map((b) => {
                const { x, y } = project(b.latitude, b.longitude);
                return (
                  <g key={b.id}>
                    <circle
                      cx={x}
                      cy={y}
                      r={b.high_risk_batches > 0 ? 11 : 8}
                      fill={
                        b.high_risk_batches > 0
                          ? "rgba(251,191,36,0.22)"
                          : "rgba(56,189,248,0.22)"
                      }
                    />
                    <circle
                      cx={x}
                      cy={y}
                      r={5}
                      fill={b.high_risk_batches > 0 ? "#FBBF24" : "#38BDF8"}
                    />
                    <text
                      x={x + 9}
                      y={y + 4}
                      fill="#E2E8F0"
                      fontSize="10"
                      fontWeight="600"
                    >
                      {b.city} ({b.code})
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-[#0B2242] via-[#12315E] to-[#0B2242] px-8 py-9 text-center text-white shadow-xl sm:flex-row sm:text-left">
          <div>
            <h3 className="font-serif text-2xl font-semibold sm:text-3xl">
              Collaborating for a Zero-Waste Tomorrow
            </h3>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              Sign in with Google OAuth to manage batches, dispense via FEFO, and execute AI transfers.
            </p>
          </div>
          <button
            onClick={user ? onOpenDashboard : onOpenAuth}
            className="shrink-0 rounded-full bg-white px-7 py-3 text-sm font-bold text-[#07162B] shadow-lg hover:bg-sky-50 transition"
          >
            {user ? "Launch Console" : "Get Started"}
          </button>
        </div>
      </section>

      {/* Structured Dark Footer */}
      <footer className="bg-[#040C18] py-12 text-slate-400">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2 text-white">
              <Activity className="h-5 w-5 text-sky-400" />
              <span className="font-bold tracking-wide">MEDICYCLE</span>
            </div>
            <p className="mt-3 text-xs leading-relaxed">
              AI-Powered Medicine Expiry &amp; Inventory Optimization System built with
              FastAPI, scikit-learn, SciPy, SQLAlchemy, and React.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Platform
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <a href="#capabilities" className="hover:text-white">
                  FEFO Batch Tracking
                </a>
              </li>
              <li>
                <a href="#ai-engine" className="hover:text-white">
                  Ridge Demand Forecasting
                </a>
              </li>
              <li>
                <a href="#network" className="hover:text-white">
                  LP Clinic Redistribution
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Security &amp; Compliance
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>Google OAuth 2.0 Verification</li>
              <li>HttpOnly DB-Backed Sessions</li>
              <li>Role-Based Access Control</li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              API &amp; Docs
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>FastAPI OpenAPI at /docs</li>
              <li>CSV Bulk Import &amp; Export</li>
              <li>Live AI Inventory Copilot</li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
