import React, { useEffect, useState } from "react";
import { Box, Database, Info, Network, Server } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../lib/api";
import { PageSkeleton } from "../components/Skeleton";
import { useToast } from "../context/ToastContext";

export const InfrastructurePage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .infrastructure()
      .then(setData)
      .catch((err) => showToast(err?.message || "Failed to load infrastructure.", "error"))
      .finally(() => setLoading(false));
  }, [showToast]);

  if (loading) return <PageSkeleton />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Infrastructure Monitoring</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            AWS EC2 compute nodes, RDS connectivity, network throughput, and Kubernetes pods.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300 self-start">
          <Info className="w-3.5 h-3.5" />
          Simulated AWS &amp; EKS Inventory
        </span>
      </div>

      {/* EC2 Instances */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Server className="w-4 h-4 text-[#648CFF]" />
          <h2 className="text-base font-semibold">AWS EC2 Instances</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.ec2Instances.map((inst: any) => (
            <div
              key={inst.id}
              className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/50 dark:bg-white/[0.03] p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-sm">{inst.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {inst.id} · {inst.type} · {inst.az}
                  </div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    inst.status === "healthy"
                      ? "bg-emerald-500/15 text-emerald-500"
                      : "bg-amber-500/15 text-amber-500"
                  }`}
                >
                  {inst.status}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-500 dark:text-slate-400">CPU</span>
                    <span className="font-semibold">{inst.cpu}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${inst.cpu > 75 ? "bg-amber-400" : "bg-[#648CFF]"}`}
                      style={{ width: `${inst.cpu}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-500 dark:text-slate-400">Memory</span>
                    <span className="font-semibold">{inst.memory}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                    <div className="h-full rounded-full bg-[#9275FF]" style={{ width: `${inst.memory}%` }} />
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-200/60 dark:border-white/10 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Network: {inst.networkMbps} Mbps</span>
                <span>Uptime: {inst.uptime}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Network Traffic + Database Connectivity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Network className="w-4 h-4 text-[#648CFF]" />
            <h2 className="text-base font-semibold">Network Traffic (Mbps)</h2>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.networkTrafficSeries}>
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
                <Area type="monotone" dataKey="outbound" stroke="#648CFF" fill="#648CFF" fillOpacity={0.2} />
                <Area type="monotone" dataKey="inbound" stroke="#9275FF" fill="#9275FF" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Database className="w-4 h-4 text-[#9275FF]" />
            <h2 className="text-base font-semibold">Database Connectivity</h2>
          </div>
          <div className="space-y-3">
            {data.databases.map((db: any) => (
              <div
                key={db.name}
                className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/50 dark:bg-white/[0.03] p-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold">{db.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {db.engine} · Pool {db.connections}
                  </div>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      db.status === "connected"
                        ? "bg-emerald-500/15 text-emerald-500"
                        : "bg-amber-500/15 text-amber-500"
                    }`}
                  >
                    {db.status}
                  </span>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {db.latencyMs} ms
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Kubernetes Pod Status */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Box className="w-4 h-4 text-emerald-400" />
          <h2 className="text-base font-semibold">Kubernetes Pod Status</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200/70 dark:border-white/10 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4">Pod</th>
                <th className="py-2.5 pr-4">Namespace</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4">Restarts</th>
                <th className="py-2.5 pr-4">CPU</th>
                <th className="py-2.5">Memory</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/50 dark:divide-white/5">
              {data.kubernetesPods.map((pod: any) => (
                <tr key={pod.name} className="hover:bg-slate-200/30 dark:hover:bg-white/[0.02]">
                  <td className="py-3 pr-4 font-mono text-xs">{pod.name}</td>
                  <td className="py-3 pr-4 text-xs text-slate-500 dark:text-slate-400">{pod.namespace}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        pod.status === "Running"
                          ? "bg-emerald-500/15 text-emerald-500"
                          : "bg-amber-500/15 text-amber-500"
                      }`}
                    >
                      {pod.status}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-xs">{pod.restarts}</td>
                  <td className="py-3 pr-4 text-xs">{pod.cpu}</td>
                  <td className="py-3 text-xs">{pod.memory}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
