import React, { useEffect, useState } from "react";
import { Download, FileBarChart2, ShieldCheck } from "lucide-react";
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

export const ReportsPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .reports()
      .then(setData)
      .catch((err) => showToast(err?.message || "Failed to load SLO reports.", "error"))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleDownload = (format: "csv" | "json") => {
    window.open(`/api/reports/export?format=${format}`, "_blank", "noopener");
    showToast(`Exporting SLO report (${format.toUpperCase()})...`, "info");
  };

  if (loading) return <PageSkeleton />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">SLO &amp; Reliability Reports</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Service Level Indicators, error budget burn, MTTR, and reliability trends ({data.period}).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleDownload("csv")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-white/15 bg-white/60 dark:bg-white/5 hover:bg-white/80 dark:hover:bg-white/10 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={() => handleDownload("json")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#648CFF] to-[#9275FF] text-white"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Availability (30d)</div>
          <div className="mt-1 text-2xl font-bold text-emerald-400">{data.summary.availabilityPct}%</div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">SLO Target</div>
          <div className="mt-1 text-2xl font-bold">{data.summary.sloTargetPct}%</div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Error Budget Remaining</div>
          <div className="mt-1 text-2xl font-bold text-[#648CFF]">
            {data.summary.errorBudgetRemainingPct}%
          </div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Mean Time to Recovery</div>
          <div className="mt-1 text-2xl font-bold text-[#9275FF]">{data.summary.mttrMinutes}m</div>
        </div>
      </div>

      {/* SLO Objectives Table */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="w-4 h-4 text-[#648CFF]" />
          <h2 className="text-base font-semibold">SLIs &amp; Error Budget Consumption</h2>
        </div>
        <div className="space-y-4">
          {data.slos.map((slo: any) => (
            <div key={slo.name} className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-sm">{slo.name}</span>
                <div className="flex items-center gap-3">
                  <span className="text-slate-500 dark:text-slate-400">
                    SLI: <strong className="text-slate-900 dark:text-white">{slo.sli}</strong> / Target{" "}
                    {slo.target}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      slo.status === "healthy"
                        ? "bg-emerald-500/15 text-emerald-500"
                        : "bg-amber-500/15 text-amber-500"
                    }`}
                  >
                    {slo.budgetRemaining}% budget left
                  </span>
                </div>
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    slo.budgetRemaining < 35 ? "bg-amber-400" : "bg-gradient-to-r from-[#648CFF] to-[#9275FF]"
                  }`}
                  style={{ width: `${slo.budgetRemaining}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Trends Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <FileBarChart2 className="w-4 h-4 text-[#648CFF]" />
            <h2 className="text-base font-semibold">Weekly MTTR Trend (minutes)</h2>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                <XAxis dataKey="week" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(15, 23, 42, 0.92)",
                    borderColor: "rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                    color: "#f8fafc",
                  }}
                />
                <Line type="monotone" dataKey="mttr" name="MTTR (min)" stroke="#9275FF" strokeWidth={2.4} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <h2 className="text-base font-semibold mb-4">Weekly Incident Frequency</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                <XAxis dataKey="week" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(15, 23, 42, 0.92)",
                    borderColor: "rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                    color: "#f8fafc",
                  }}
                />
                <Bar dataKey="incidents" name="Incidents" fill="#648CFF" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
