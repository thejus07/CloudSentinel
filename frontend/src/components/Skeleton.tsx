import React from "react";

export const SkeletonCard: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div className={`glass-card rounded-2xl p-5 animate-pulse ${className}`}>
    <div className="h-3.5 w-24 bg-slate-300/40 dark:bg-white/10 rounded-full mb-4" />
    <div className="h-8 w-32 bg-slate-300/50 dark:bg-white/15 rounded-xl mb-3" />
    <div className="h-2.5 w-full bg-slate-300/30 dark:bg-white/5 rounded-full" />
  </div>
);

export const PageSkeleton: React.FC = () => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <SkeletonCard className="lg:col-span-2 h-72" />
      <SkeletonCard className="h-72" />
    </div>
  </div>
);
