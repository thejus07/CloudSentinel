import React, { useEffect, useState } from "react";
import { Activity, Bell, Search, Terminal } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../lib/api";
import { PageSkeleton } from "../components/Skeleton";
import { useToast } from "../context/ToastContext";

const RANGES = ["1h", "6h", "24h", "7d"] as const;

export const MonitoringPage: React.FC = () => {
  const [range, setRange] = useState<(typeof RANGES)[number]>("24h");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [logLevel, setLogLevel] = useState<string>("ALL");
  const [logQuery, setLogQuery] = useState<string>("");
  const { showToast } = useToast();

  useEffect(() => {
    setLoading(true);
    api
      .monitoring(range)
      .then(setData)
      .catch((err) => showToast(err?.message || "Failed to load observability metrics.", "error"))
      .finally(() => setLoading(false));
  }, [range, showToast]);

  if (loading && !data) return <PageSkeleton />;
  if (!data) return null;

  const filteredLogs = data.logs.filter((log: any) => {
    const levelOk = logLevel === "ALL" || log.level === logLevel;
    const q = logQuery.trim().toLowerCase();
    const textOk =
      !q || log.message.toLowerCase().includes(q) || log.service.toLowerCase().includes(q);
    return levelOk && textOk;
  });

  return (
    <div className="space-y-6">
      {/* Header + Time Range */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Observability Center</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            CPU, memory, request throughput, error rates, latency percentiles, logs &amp; alert history.
          </p>
        </div>

        <div className="inline-flex rounded-2xl border border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/5 p-1 self-start">
          {RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold uppercase transition-all ${
                range === r
                  ? "bg-gradient-to-r from-[#648CFF] to-[#9275FF] text-white shadow"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* 2x2 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* CPU & Memory */}
        <div className="glass-card rounded-2xl p-5">
          <h2 className="text-base font-semibold mb-1">CPU &amp; Memory Utilization (%)</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Prometheus node_exporter · Sample</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.metrics}>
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
                <Line type="monotone" dataKey="cpu" name="CPU %" stroke="#648CFF" strokeWidth={2.2} dot={false} />
                <Line type="monotone" dataKey="memory" name="Memory %" stroke="#9275FF" strokeWidth={2.2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Request Rate & Error Rate */}
        <div className="glass-card rounded-2xl p-5">
          <h2 className="text-base font-semibold mb-1">Request Rate (req/s) &amp; Error %</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Ingress gateway telemetry · Sample</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.metrics}>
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
                <Bar dataKey="rps" name="Req/s" fill="#648CFF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Application Latency */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-4 h-4 text-[#9275FF]" />
            <h2 className="text-base font-semibold">Application Latency (ms)</h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">p50 / p95 / p99 response times</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.metrics}>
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
                <Line type="monotone" dataKey="p50Ms" name="p50 (ms)" stroke="#34D399" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="p95Ms" name="p95 (ms)" stroke="#648CFF" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="p99Ms" name="p99 (ms)" stroke="#F87171" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* HTTP Response Codes */}
        <div className="glass-card rounded-2xl p-5">
          <h2 className="text-base font-semibold mb-1">HTTP Response Codes</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Breakdown across edge ingress</p>
          <div className="space-y-3">
            {data.httpCodes.map((item: any) => (
              <div key={item.code}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium">{item.code}</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {item.count.toLocaleString()} ({item.pct}%)
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      item.code.startsWith("5")
                        ? "bg-rose-400"
                        : item.code.startsWith("4")
                        ? "bg-amber-400"
                        : "bg-[#648CFF]"
                    }`}
                    style={{ width: `${Math.max(4, item.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Logs Explorer + Alert History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-5 lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-[#648CFF]" />
              <h2 className="text-base font-semibold">Logs Explorer</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={logQuery}
                  onChange={(e) => setLogQuery(e.target.value)}
                  placeholder="Filter logs..."
                  className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/5 pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#648CFF]/50"
                />
              </div>
              {["ALL", "INFO", "WARN", "ERROR"].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setLogLevel(lvl)}
                  className={`px-2.5 py-1 rounded-xl text-xs font-semibold ${
                    logLevel === lvl
                      ? "bg-[#648CFF] text-white"
                      : "bg-slate-200/60 dark:bg-white/5 text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No log entries match your current filter.
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {filteredLogs.map((log: any) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-slate-200/70 dark:border-white/10 bg-slate-900/[0.03] dark:bg-black/25 px-3 py-2.5 font-mono text-xs flex flex-col sm:flex-row sm:items-center gap-2"
                >
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold self-start ${
                      log.level === "ERROR"
                        ? "bg-rose-500/20 text-rose-400"
                        : log.level === "WARN"
                        ? "bg-amber-500/20 text-amber-400"
                        : "bg-sky-500/20 text-sky-400"
                    }`}
                  >
                    {log.level}
                  </span>
                  <span className="text-[#648CFF] shrink-0">{log.service}</span>
                  <span className="text-slate-700 dark:text-slate-300 flex-1">{log.message}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Bell className="w-4 h-4 text-amber-400" />
            <h2 className="text-base font-semibold">Alert History</h2>
          </div>
          <div className="space-y-3">
            {data.alerts.map((alert: any) => (
              <div
                key={alert.id}
                className="rounded-2xl border border-slate-200/70 dark:border-white/10 bg-white/50 dark:bg-white/[0.03] p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">{alert.rule}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      alert.state === "firing"
                        ? "bg-rose-500/20 text-rose-400"
                        : "bg-emerald-500/20 text-emerald-400"
                    }`}
                  >
                    {alert.state}
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Target: {alert.target}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
