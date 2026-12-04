import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  AlertOctagon,
  Clock,
  Cpu,
  HardDrive,
  Info,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../lib/api";
import { AnimatedCounter } from "../components/AnimatedCounter";
import { PageSkeleton } from "../components/Skeleton";
import { useToast } from "../context/ToastContext";

export const OverviewPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { showToast } = useToast();

  const load = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const payload = await api.overview();
      setData(payload);
      if (isRefresh) showToast("Telemetry refreshed.", "info");
    } catch (err: any) {
      showToast(err?.message || "Failed to load overview telemetry.", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <PageSkeleton />;
  if (!data) return null;

  const kpis = [
    {
      label: "Infrastructure Health",
      value: data.kpis.infrastructureHealth,
      decimals: 1,
      suffix: "%",
      icon: ShieldCheck,
      accent: "text-emerald-400",
      barColor: "bg-emerald-400",
      sub: "All 4 availability zones nominal",
    },
    {
      label: "Application Availability",
      value: data.kpis.applicationAvailability,
      decimals: 2,
      suffix: "%",
      icon: Activity,
      accent: "text-[#648CFF]",
      barColor: "bg-[#648CFF]",
      sub: "30-day rolling SLA target 99.95%",
    },
    {
      label: "Active Incidents",
      value: data.kpis.activeIncidents,
      decimals: 0,
      suffix: "",
      icon: AlertOctagon,
      accent: data.kpis.activeIncidents > 0 ? "text-amber-400" : "text-emerald-400",
      barColor: data.kpis.activeIncidents > 0 ? "bg-amber-400" : "bg-emerald-400",
      sub: "1 critical · 1 acknowledged",
    },
    {
      label: "Average Response Time",
      value: data.kpis.avgResponseTimeMs,
      decimals: 0,
      suffix: "ms",
      icon: Clock,
      accent: "text-[#9275FF]",
      barColor: "bg-[#9275FF]",
      sub: "p50 edge gateway latency",
    },
    {
      label: "CPU Utilization",
      value: data.kpis.cpuUtilization,
      decimals: 1,
      suffix: "%",
      icon: Cpu,
      accent: "text-sky-400",
      barColor: "bg-sky-400",
      sub: "32 vCPU cluster aggregate",
    },
    {
      label: "Memory Utilization",
      value: data.kpis.memoryUtilization,
      decimals: 1,
      suffix: "%",
      icon: HardDrive,
      accent: "text-violet-400",
      barColor: "bg-violet-400",
      sub: "41.1 GB / 64.0 GB allocated",
    },
  ];

  const totalRequests = data.requestDistribution.reduce(
    (sum: number, item: any) => sum + item.count,
    0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            Good morning, Admin
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Here&apos;s your cloud infrastructure health overview.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300">
            <Info className="w-3.5 h-3.5" />
            {data.dataSourceLabel}
          </span>
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-semibold bg-gradient-to-r from-[#648CFF] to-[#9275FF] text-white shadow-md shadow-[#648CFF]/25 hover:opacity-95 transition-opacity disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          const pct = kpi.suffix === "%" ? Math.min(100, kpi.value) : Math.min(100, kpi.value * 1.4);
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.04 }}
              className="glass-card rounded-2xl p-5 hover:border-[#648CFF]/40 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </span>
                <div className="p-2 rounded-xl bg-slate-200/60 dark:bg-white/5">
                  <Icon className={`w-4 h-4 ${kpi.accent}`} />
                </div>
              </div>
              <div className="mt-3 text-3xl font-bold tracking-tight">
                <AnimatedCounter
                  value={kpi.value}
                  decimals={kpi.decimals}
                  suffix={kpi.suffix}
                />
              </div>
              <div className="mt-3 h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.7, delay: 0.1 + idx * 0.04 }}
                  className={`h-full rounded-full ${kpi.barColor}`}
                />
              </div>
              <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">{kpi.sub}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Traffic Overview */}
        <div className="glass-card rounded-2xl p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold">Traffic Overview</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Requests per hour · {data.cluster} (Sample)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#648CFF]" /> HTTPS
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#9275FF]" /> API
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> HTTP
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trafficSeries}>
                <defs>
                  <linearGradient id="httpsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#648CFF" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#648CFF" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="apiGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#9275FF" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#9275FF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(15, 23, 42, 0.92)",
                    borderColor: "rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                    color: "#f8fafc",
                  }}
                />
                <Area type="monotone" dataKey="https" stroke="#648CFF" strokeWidth={2.2} fill="url(#httpsGrad)" />
                <Area type="monotone" dataKey="api" stroke="#9275FF" strokeWidth={2} fill="url(#apiGrad)" />
                <Area type="monotone" dataKey="http" stroke="#34D399" strokeWidth={1.6} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Request Distribution Donut */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold">Request Distribution</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">By HTTP response class</p>
          </div>

          <div className="relative h-48 w-full my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.requestDistribution}
                  dataKey="percentage"
                  nameKey="code"
                  innerRadius={56}
                  outerRadius={76}
                  paddingAngle={3}
                  stroke="none"
                >
                  {data.requestDistribution.map((entry: any) => (
                    <Cell key={entry.code} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(15, 23, 42, 0.92)",
                    borderColor: "rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                    color: "#f8fafc",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold">{(totalRequests / 1_000_000).toFixed(1)}M</span>
              <span className="text-[11px] text-slate-400">total</span>
            </div>
          </div>

          <div className="space-y-2">
            {data.requestDistribution.map((item: any) => (
              <div key={item.code} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-600 dark:text-slate-300">{item.code}</span>
                </div>
                <span className="font-semibold">{item.percentage}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Runtime & Services Strip */}
      <div>
        <h2 className="text-base font-semibold mb-3">Runtime &amp; Platform Services</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {data.services.map((svc: any) => (
            <div
              key={svc.name}
              className="glass-card rounded-2xl p-4 hover:border-[#648CFF]/35 transition-colors"
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <div className="text-sm font-semibold">{svc.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">v{svc.version}</div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Active
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                {svc.metrics.map((m: any) => (
                  <div key={m.label} className="rounded-xl bg-slate-200/50 dark:bg-white/5 px-2.5 py-2">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">{m.label}</div>
                    <div className="font-semibold mt-0.5">{m.value}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
