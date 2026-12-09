"use client";

import React from "react";
import { motion } from "framer-motion";
import { Clock, PackageCheck, Search, Sparkles } from "lucide-react";
import { DashboardMetrics } from "@/lib/types";

interface MetricsBarProps {
  metrics: DashboardMetrics;
}

export function MetricsBar({ metrics }: MetricsBarProps) {
  const stats = [
    {
      label: "Active Lost",
      value: metrics.activeLostReports,
      sub: "Awaiting match",
      icon: Search,
      topAccent: "border-t-2 border-t-rose-500/85",
      iconClass:
        "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 ring-1 ring-rose-200/70 dark:ring-rose-500/20",
    },
    {
      label: "Found Logged",
      value: metrics.foundItemsLogged,
      sub: "At campus desks",
      icon: PackageCheck,
      topAccent: "border-t-2 border-t-emerald-500/85",
      iconClass:
        "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 ring-1 ring-emerald-200/70 dark:ring-emerald-500/20",
    },
    {
      label: "AI Matches",
      value: metrics.aiMatchesMade,
      sub: "High-confidence",
      icon: Sparkles,
      topAccent: "border-t-2 border-t-blue-500/85",
      iconClass:
        "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 ring-1 ring-blue-200/70 dark:ring-blue-500/20",
    },
    {
      label: "Avg. Recovery",
      value: `${metrics.avgRecoveryTimeHours}h`,
      sub: `${metrics.recoveredCount} recovered`,
      icon: Clock,
      topAccent: "border-t-2 border-t-amber-500/85",
      iconClass:
        "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 ring-1 ring-amber-200/70 dark:ring-amber-500/20",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {stats.map((stat, idx) => {
        const Icon = stat.icon;
        return (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: idx * 0.04 }}
            className={`surface h-full min-h-[96px] p-3.5 sm:p-4 flex flex-col justify-between ${stat.topAccent}`}
          >
            <div className="flex items-start justify-between gap-2.5">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                {stat.label}
              </span>
              <span className={`p-1.5 rounded-lg shrink-0 ${stat.iconClass}`}>
                <Icon className="w-3.5 h-3.5" />
              </span>
            </div>

            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl sm:text-[26px] leading-none font-bold font-mono tabular-nums tracking-tight text-slate-900 dark:text-white">
                {stat.value}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 truncate">
                {stat.sub}
              </span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
