import React, { useEffect, useState } from "react";
import { AlertOctagon, CheckCircle2, Clock, FileText, ShieldAlert, X } from "lucide-react";
import { api } from "../lib/api";
import { PageSkeleton } from "../components/Skeleton";
import { useToast } from "../context/ToastContext";

export const IncidentsPage: React.FC = () => {
  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "active" | "acknowledged" | "resolved">("all");
  const [resolvingTarget, setResolvingTarget] = useState<any | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [postIncidentReview, setPostIncidentReview] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const { showToast } = useToast();

  const load = async () => {
    try {
      const res = await api.incidents();
      setIncidents(res.incidents);
    } catch (err: any) {
      showToast(err?.message || "Failed to load incidents.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAcknowledge = async (id: string) => {
    setBusyId(id);
    try {
      const res = await api.acknowledgeIncident(id);
      setIncidents((prev) => prev.map((inc) => (inc.id === id ? res.incident : inc)));
      showToast(`Incident ${id} acknowledged.`, "info");
    } catch (err: any) {
      showToast(err?.message || "Failed to acknowledge incident.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingTarget) return;
    if (resolutionNotes.trim().length < 3) {
      showToast("Please enter brief resolution notes.", "error");
      return;
    }

    setBusyId(resolvingTarget.id);
    try {
      const res = await api.resolveIncident(
        resolvingTarget.id,
        resolutionNotes.trim(),
        postIncidentReview.trim() || undefined
      );
      setIncidents((prev) =>
        prev.map((inc) => (inc.id === resolvingTarget.id ? res.incident : inc))
      );
      showToast(`Incident ${resolvingTarget.id} marked as resolved.`, "success");
      setResolvingTarget(null);
      setResolutionNotes("");
      setPostIncidentReview("");
    } catch (err: any) {
      showToast(err?.message || "Failed to resolve incident.", "error");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <PageSkeleton />;

  const filtered = incidents.filter((inc) => filter === "all" || inc.status === filter);

  const severityBadge = (sev: string) => {
    if (sev === "critical") return "bg-rose-500/15 text-rose-500 border-rose-500/30";
    if (sev === "warning") return "bg-amber-500/15 text-amber-500 border-amber-500/30";
    return "bg-emerald-500/15 text-emerald-500 border-emerald-500/30";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Incident Management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Triage active alerts, document root causes, and complete post-incident reviews.
          </p>
        </div>

        <div className="inline-flex rounded-2xl border border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/5 p-1 self-start">
          {(["all", "active", "acknowledged", "resolved"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all ${
                filter === tab
                  ? "bg-gradient-to-r from-[#648CFF] to-[#9275FF] text-white shadow"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
          <div className="text-base font-semibold">No incidents in this view</div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            All matching services are operating within SLO thresholds.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((inc) => (
            <div key={inc.id} className="glass-card rounded-2xl p-5">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#648CFF]">{inc.id}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${severityBadge(
                        inc.severity
                      )}`}
                    >
                      {inc.severity}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-200/70 dark:bg-white/10 capitalize">
                      {inc.status}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      Detected {new Date(inc.detectedAt).toLocaleString()}
                    </span>
                  </div>

                  <h2 className="text-base font-semibold">{inc.title}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Service: <span className="font-mono text-slate-700 dark:text-slate-200">{inc.service}</span> ·{" "}
                    {inc.impact}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                    <div className="rounded-xl bg-slate-200/50 dark:bg-white/[0.04] p-3 text-xs">
                      <div className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 mb-1">
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                        Root Cause
                      </div>
                      <p className="text-slate-600 dark:text-slate-400">{inc.rootCause}</p>
                    </div>
                    <div className="rounded-xl bg-slate-200/50 dark:bg-white/[0.04] p-3 text-xs">
                      <div className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 mb-1">
                        <FileText className="w-3.5 h-3.5 text-[#648CFF]" />
                        Resolution &amp; Post-Incident Review
                      </div>
                      <p className="text-slate-600 dark:text-slate-400">
                        {inc.resolutionNotes || "Awaiting engineer resolution notes."}
                      </p>
                      {inc.postIncidentReview && (
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 italic">
                          PIR: {inc.postIncidentReview}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {inc.status !== "resolved" && (
                  <div className="flex sm:flex-row lg:flex-col gap-2 shrink-0">
                    {inc.status === "active" && (
                      <button
                        onClick={() => handleAcknowledge(inc.id)}
                        disabled={busyId === inc.id}
                        className="px-4 py-2 rounded-xl text-xs font-semibold border border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-300 hover:bg-amber-500/25 transition-colors disabled:opacity-50"
                      >
                        Acknowledge
                      </button>
                    )}
                    <button
                      onClick={() => setResolvingTarget(inc)}
                      disabled={busyId === inc.id}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500/20 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/30 transition-colors disabled:opacity-50"
                    >
                      Resolve Incident
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Resolve Incident Modal */}
      {resolvingTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div className="glass-card rounded-3xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <AlertOctagon className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-semibold">Resolve {resolvingTarget.id}</h3>
              </div>
              <button
                onClick={() => setResolvingTarget(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-xl hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleResolveSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1.5">Resolution Notes *</label>
                <textarea
                  rows={3}
                  required
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Describe the remediation applied..."
                  className="w-full rounded-2xl border border-slate-200 dark:border-white/15 bg-white/70 dark:bg-white/5 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#648CFF]/60"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">Post-Incident Review (optional)</label>
                <textarea
                  rows={2}
                  value={postIncidentReview}
                  onChange={(e) => setPostIncidentReview(e.target.value)}
                  placeholder="Follow-up action items..."
                  className="w-full rounded-2xl border border-slate-200 dark:border-white/15 bg-white/70 dark:bg-white/5 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#648CFF]/60"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResolvingTarget(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-white/15"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === resolvingTarget.id}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#648CFF] to-[#9275FF] text-white"
                >
                  Confirm Resolution
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
