import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Play, ShieldCheck, Workflow, X } from "lucide-react";
import { api } from "../lib/api";
import { PageSkeleton } from "../components/Skeleton";
import { useToast } from "../context/ToastContext";

export const AutomationPage: React.FC = () => {
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmTarget, setConfirmTarget] = useState<any | null>(null);
  const [executing, setExecuting] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .automation()
      .then((res) => {
        setWorkflows(res.workflows);
        setHistory(res.history);
      })
      .catch((err) => showToast(err?.message || "Failed to load automation workflows.", "error"))
      .finally(() => setLoading(false));
  }, [showToast]);

  const executeConfirmed = async () => {
    if (!confirmTarget) return;
    setExecuting(true);
    try {
      const res = await api.executeAutomation(confirmTarget.id);
      setHistory((prev) => [res.run, ...prev]);
      setWorkflows((prev) => prev.map((w) => (w.id === confirmTarget.id ? res.workflow : w)));
      showToast(`Executed "${confirmTarget.name}" successfully.`, "success");
      setConfirmTarget(null);
    } catch (err: any) {
      showToast(err?.message || "Automation execution failed.", "error");
    } finally {
      setExecuting(false);
    }
  };

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Automation Center</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Self-healing workflows, Kubernetes pod restarts, CPU threshold scaling, and recovery runbooks.
        </p>
      </div>

      {/* Workflows Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {workflows.map((wf) => (
          <div key={wf.id} className="glass-card rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#648CFF]/15 text-[#648CFF]">
                  {wf.category}
                </span>
                <span
                  className={`text-[11px] font-semibold uppercase ${
                    wf.impactLevel === "elevated" ? "text-amber-400" : "text-emerald-400"
                  }`}
                >
                  {wf.impactLevel === "elevated" ? "Infra-Changing" : "Read-Only Check"}
                </span>
              </div>
              <h2 className="mt-3 text-base font-semibold">{wf.name}</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{wf.description}</p>
              <div className="mt-3 text-xs font-mono text-slate-500 dark:text-slate-400">
                Target: {wf.target}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200/60 dark:border-white/10 flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Last run: {new Date(wf.lastRun).toLocaleTimeString()}
              </span>
              <button
                onClick={() => setConfirmTarget(wf)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#648CFF] to-[#9275FF] text-white shadow-sm hover:opacity-95 transition-opacity"
              >
                <Play className="w-3.5 h-3.5" />
                Run Workflow
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Execution History */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Workflow className="w-4 h-4 text-[#9275FF]" />
          <h2 className="text-base font-semibold">Automation Execution History</h2>
        </div>
        <div className="space-y-3">
          {history.map((run) => (
            <div
              key={run.id}
              className="rounded-2xl border border-slate-200/70 dark:border-white/10 bg-white/50 dark:bg-white/[0.03] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#648CFF]">{run.id}</span>
                  <span className="text-sm font-semibold">{run.workflowName}</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{run.summary}</p>
              </div>
              <div className="flex items-center gap-3 text-xs shrink-0">
                <span className="inline-flex items-center gap-1 text-emerald-500 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {run.status}
                </span>
                <span className="text-slate-500 dark:text-slate-400">{run.duration}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Confirmation Dialog */}
      {confirmTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div className="glass-card rounded-3xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                {confirmTarget.impactLevel === "elevated" ? (
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                ) : (
                  <ShieldCheck className="w-5 h-5 text-[#648CFF]" />
                )}
                <h3 className="text-base font-semibold">Confirm Automation Action</h3>
              </div>
              <button
                onClick={() => setConfirmTarget(null)}
                aria-label="Close confirmation"
                className="p-1.5 rounded-xl hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300">
              You are about to execute <span className="font-semibold">{confirmTarget.name}</span> on{" "}
              <span className="font-mono text-xs">{confirmTarget.target}</span>.
            </p>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {confirmTarget.impactLevel === "elevated"
                ? "This action modifies live cluster state (simulated in demo mode). Confirm to proceed."
                : "This is a non-destructive diagnostic check."}
            </p>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setConfirmTarget(null)}
                disabled={executing}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-white/15"
              >
                Cancel
              </button>
              <button
                onClick={executeConfirmed}
                disabled={executing}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#648CFF] to-[#9275FF] text-white disabled:opacity-60"
              >
                {executing ? "Executing..." : "Confirm & Execute"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
