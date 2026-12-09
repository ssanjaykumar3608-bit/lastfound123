"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
} from "lucide-react";
import { CAMPUS_ZONES } from "@/lib/campusGraph";
import {
  CampusZoneId,
  ItemStatus,
  MatchRecord,
  PublicLostFoundItem,
} from "@/lib/types";

interface MatchFeedProps {
  items: PublicLostFoundItem[];
  matches: MatchRecord[];
  selectedZone: CampusZoneId | "all";
  onOpenVerify: (match: MatchRecord) => void;
  onInspectItem: (item: PublicLostFoundItem) => void;
  onInspectMatchTrace: (match: MatchRecord) => void;
}

type FeedFilter = "matches" | "all" | "lost" | "found";

// Lets div-based clickable tiles be used from the keyboard (Enter / Space).
const onActivateKey =
  (action: () => void) => (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      action();
    }
  };

const STATUS_BADGE: Record<ItemStatus | "Flagged", string> = {
  Reported:
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  Matched:
    "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800",
  Verifying:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800",
  Verified:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800",
  Recovered:
    "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800",
  Flagged:
    "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800",
};

function ConfidenceRing({
  score,
  size = "md",
}: {
  score: number;
  size?: "sm" | "md";
}) {
  const isSmall = size === "sm";
  const radius = isSmall ? 8 : 22;
  const view = isSmall ? 22 : 56;
  const center = view / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const strokeColor =
    score >= 85 ? "#10b981" : score >= 75 ? "#3b82f6" : "#f59e0b";

  if (isSmall) {
    return (
      <svg className="w-4 h-4 -rotate-90 shrink-0" viewBox="0 0 22 22">
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          className="text-blue-200 dark:text-blue-900"
        />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
    );
  }

  return (
    <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute text-xs font-bold font-mono text-slate-900 dark:text-white">
        {score}%
      </span>
    </div>
  );
}

export function MatchFeed({
  items,
  matches,
  selectedZone,
  onOpenVerify,
  onInspectItem,
  onInspectMatchTrace,
}: MatchFeedProps) {
  const [filter, setFilter] = useState<FeedFilter>("matches");
  const [searchQuery, setSearchQuery] = useState("");

  const itemMap = useMemo(() => {
    const map = new Map<string, PublicLostFoundItem>();
    for (const item of items) map.set(item.id, item);
    return map;
  }, [items]);

  const bestMatchByItemId = useMemo(() => {
    const map = new Map<string, MatchRecord>();
    for (const m of matches) {
      const prevLost = map.get(m.lostItemId);
      if (!prevLost || m.compositeScore > prevLost.compositeScore) {
        map.set(m.lostItemId, m);
      }
      const prevFound = map.get(m.foundItemId);
      if (!prevFound || m.compositeScore > prevFound.compositeScore) {
        map.set(m.foundItemId, m);
      }
    }
    return map;
  }, [matches]);

  const zoneScopedItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedZone !== "all" && item.zoneId !== selectedZone) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${item.title} ${item.description} ${item.caseCode} ${item.attributes.brandModel} ${item.attributes.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, selectedZone, searchQuery]);

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      const lost = itemMap.get(m.lostItemId);
      const found = itemMap.get(m.foundItemId);
      if (!lost || !found) return false;
      if (
        selectedZone !== "all" &&
        lost.zoneId !== selectedZone &&
        found.zoneId !== selectedZone
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${lost.title} ${found.title} ${lost.caseCode} ${found.caseCode} ${m.reasoning}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [matches, itemMap, selectedZone, searchQuery]);

  const filteredItems = useMemo(() => {
    if (filter === "lost")
      return zoneScopedItems.filter((i) => i.type === "lost");
    if (filter === "found")
      return zoneScopedItems.filter((i) => i.type === "found");
    return zoneScopedItems;
  }, [zoneScopedItems, filter]);

  const lostCount = zoneScopedItems.filter((i) => i.type === "lost").length;
  const foundCount = zoneScopedItems.filter((i) => i.type === "found").length;

  const segments: {
    id: FeedFilter;
    label: string;
    count: number;
    icon?: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: "matches",
      label: "AI Match Case Files",
      count: filteredMatches.length,
      icon: Sparkles,
    },
    { id: "all", label: "All Items", count: zoneScopedItems.length },
    { id: "lost", label: "Lost", count: lostCount },
    { id: "found", label: "Found", count: foundCount },
  ];

  return (
    <div className="space-y-4">
      {/* Single Unified Segmented Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter cases"
          className="inline-flex flex-wrap items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 shadow-card w-fit"
        >
          {segments.map((seg) => {
            const Icon = seg.icon;
            const active = filter === seg.id;
            return (
              <button
                key={seg.id}
                onClick={() => setFilter(seg.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-semibold transition-colors ${
                  active
                    ? "bg-slate-900 text-white dark:bg-blue-600"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5" />}
                <span>{seg.label}</span>
                <span
                  className={`font-mono text-[11px] px-1.5 py-0.5 rounded-full ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {seg.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search items, #IDs, zones…"
            aria-label="Search cases"
            className="pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm w-full md:w-72 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-card"
          />
        </div>
      </div>

      {/* View 1: AI Match Case Files */}
      {filter === "matches" && (
        <div className="grid grid-cols-1 gap-4">
          {filteredMatches.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
              No AI matches found for the current zone or search filter.
            </div>
          ) : (
            filteredMatches.map((match) => {
              const lost = itemMap.get(match.lostItemId)!;
              const found = itemMap.get(match.foundItemId)!;
              const isVerified =
                match.status === "Verified" || match.status === "Recovered";

              return (
                <motion.div
                  key={match.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="surface p-4 sm:p-5 hover:shadow-card-hover transition-shadow"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                      <ConfidenceRing score={match.compositeScore} />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold font-mono tracking-tight text-slate-900 dark:text-white">
                            #{lost.caseCode} ↔ #{found.caseCode}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                              STATUS_BADGE[
                                match.status === "Notified" ||
                                match.status === "Suggested"
                                  ? "Matched"
                                  : match.status
                              ]
                            }`}
                          >
                            {match.status === "Notified"
                              ? "Matched (Alert Sent)"
                              : match.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 max-w-2xl">
                          {match.reasoning}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => onInspectMatchTrace(match)}
                        className="px-3 py-2 rounded-xl border border-transparent hover:border-slate-200 dark:hover:border-white/10 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
                      >
                        Trace Log
                      </button>
                      <button
                        onClick={() => onOpenVerify(match)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white ring-1 ring-white/15 shadow-sm transition-all ${
                          isVerified
                            ? "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/25"
                            : "bg-blue-600 hover:bg-blue-500 shadow-blue-500/25"
                        }`}
                      >
                        {isVerified ? (
                          <>
                            <Ticket className="w-3.5 h-3.5" />
                            <span>View Handoff Pass</span>
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Verify Ownership</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Cohesive Side-by-Side Comparison & Compact Score Strip */}
                  <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-center">
                    <div
                      role="button"
                      tabIndex={0}
                      aria-label={`Inspect lost item: ${lost.title}`}
                      onClick={() => onInspectItem(lost)}
                      onKeyDown={onActivateKey(() => onInspectItem(lost))}
                      className="lg:col-span-4 cursor-pointer rounded-xl border border-rose-200/80 dark:border-rose-500/25 bg-rose-50/50 dark:bg-rose-950/20 p-2.5 flex items-center gap-3 hover:border-rose-400 dark:hover:border-rose-400/60 transition-colors"
                    >
                      <img
                        src={lost.imageUrl}
                        alt={lost.title}
                        loading="lazy"
                        decoding="async"
                        className="w-20 aspect-[4/3] rounded-lg object-cover border border-slate-200/90 dark:border-white/10 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300 border border-rose-200/80 dark:border-rose-500/30 text-[10px] font-bold tracking-wide">
                            LOST
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            #{lost.caseCode}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate mt-1">
                          {lost.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 truncate mt-0.5">
                          <MapPin className="w-3 h-3 shrink-0" />
                          {CAMPUS_ZONES[lost.zoneId].shortName}
                        </p>
                      </div>
                    </div>

                    <div className="flex lg:col-span-1 justify-center">
                      <span
                        aria-hidden
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200/90 dark:border-white/10 bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 shadow-sm"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                      </span>
                    </div>

                    <div
                      role="button"
                      tabIndex={0}
                      aria-label={`Inspect found item: ${found.title}`}
                      onClick={() => onInspectItem(found)}
                      onKeyDown={onActivateKey(() => onInspectItem(found))}
                      className="lg:col-span-4 cursor-pointer rounded-xl border border-emerald-200/80 dark:border-emerald-500/25 bg-emerald-50/50 dark:bg-emerald-950/20 p-2.5 flex items-center gap-3 hover:border-emerald-400 dark:hover:border-emerald-400/60 transition-colors"
                    >
                      <img
                        src={found.imageUrl}
                        alt={found.title}
                        loading="lazy"
                        decoding="async"
                        className="w-20 aspect-[4/3] rounded-lg object-cover border border-slate-200/90 dark:border-white/10 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30 text-[10px] font-bold tracking-wide">
                            FOUND
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            #{found.caseCode}
                          </span>
                          {found.hasPrivateProof && (
                            <span title="Hidden Private Proof Detail secured">
                              <Lock className="w-3 h-3 text-violet-500" />
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate mt-1">
                          {found.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 truncate mt-0.5">
                          <MapPin className="w-3 h-3 shrink-0" />
                          {CAMPUS_ZONES[found.zoneId].shortName}
                        </p>
                      </div>
                    </div>

                    {/* Sleek Compact Confidence Breakdown with Weight Hover Tooltip */}
                    <div className="lg:col-span-3 relative group/score rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-950/40 p-2.5">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Match Signals
                        </span>
                        <span
                          tabIndex={0}
                          className="inline-flex items-center gap-1 text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400 cursor-help"
                          aria-label="Composite scoring weights: Visual 45%, Proximity 30%, Time 25%"
                        >
                          <Info className="w-3 h-3" />
                          <span>45/30/25</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {[
                          {
                            label: "Visual",
                            val: match.visualScore,
                            bar: "bg-cyan-500",
                          },
                          {
                            label: "Zone",
                            val: match.locationScore,
                            bar: "bg-blue-500",
                          },
                          {
                            label: "Time",
                            val: match.timeScore,
                            bar: "bg-emerald-500",
                          },
                        ].map((sig) => (
                          <div key={sig.label} className="min-w-0">
                            <div className="flex items-baseline justify-between gap-1 text-[10px]">
                              <span className="text-slate-500 dark:text-slate-400 truncate">
                                {sig.label}
                              </span>
                              <span className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-100">
                                {sig.val}%
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 mt-1 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${sig.bar}`}
                                style={{ width: `${sig.val}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Hover Tooltip for Detailed Weight Formula */}
                      <div className="pointer-events-none opacity-0 group-hover/score:opacity-100 group-focus-within/score:opacity-100 transition-opacity duration-150 absolute right-0 bottom-full mb-2 w-60 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-900 text-white p-2.5 text-[11px] shadow-xl z-20">
                        <div className="font-semibold text-blue-300 mb-1">
                          Weighted Composite Score ({match.compositeScore}%)
                        </div>
                        <div className="space-y-0.5 font-mono tabular-nums text-[10px] text-slate-200">
                          <div>Visual &amp; Semantic (45%): {match.visualScore}%</div>
                          <div>Campus Zone Graph (30%): {match.locationScore}%</div>
                          <div>Time Plausibility (25%): {match.timeScore}%</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      )}

      {/* View 2: Case File Item Cards Grid (All / Lost / Found) */}
      {filter !== "matches" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
              No items match the current zone or filter.
            </div>
          ) : (
            filteredItems.map((item) => {
              const linkedMatch = bestMatchByItemId.get(item.id);

              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="surface group overflow-hidden hover:shadow-card-hover hover:border-blue-400/70 transition-all flex flex-col"
                >
                  {/* Thumbnail with solid high-contrast LOST / FOUND pill */}
                  <div className="relative h-40 bg-slate-100 dark:bg-slate-950 overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div className="absolute top-2.5 left-2.5">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide shadow-sm border ${
                          item.type === "lost"
                            ? "bg-rose-100 text-rose-900 border-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800"
                            : "bg-emerald-100 text-emerald-900 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800"
                        }`}
                      >
                        {item.type === "lost" ? "LOST" : "FOUND"}
                      </span>
                    </div>
                    <div className="absolute top-2.5 right-2.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border backdrop-blur-sm shadow-sm ${
                          STATUS_BADGE[item.status]
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    {item.attributes.piiDetected && (
                      <div className="absolute bottom-2 left-2.5 px-2 py-0.5 rounded-full bg-slate-950/85 text-amber-300 text-[11px] font-mono flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        PII Masked
                      </div>
                    )}
                  </div>

                  {/* Card Body with Clear Hierarchy */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3.5">
                    <div className="space-y-2">
                      {/* Card Header Row: Monospace Case ID + Radial Confidence Badge */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                            #{item.caseCode}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {item.attributes.category}
                          </span>
                        </div>

                        {linkedMatch && (
                          <button
                            type="button"
                            onClick={() => onOpenVerify(linkedMatch)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800 text-[11px] font-bold font-mono text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors shrink-0"
                            title="Open Ownership Verification for this match"
                          >
                            <ConfidenceRing
                              score={linkedMatch.compositeScore}
                              size="sm"
                            />
                            <span>{linkedMatch.compositeScore}% AI Match</span>
                          </button>
                        )}
                      </div>

                      <h3 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white line-clamp-1">
                        {item.title}
                      </h3>

                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>

                      {/* Location & Monospace Timestamp */}
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                        <span className="flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                          {CAMPUS_ZONES[item.zoneId].shortName}
                        </span>
                        <span className="flex items-center gap-1 font-mono text-[11px] shrink-0">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {new Date(item.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {item.attributes.uniqueMarks.slice(0, 2).map((mark) => (
                          <span
                            key={mark}
                            className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                          >
                            {mark}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Full-Width Subtle Outline Action Button */}
                    <button
                      type="button"
                      onClick={() => onInspectItem(item)}
                      className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>Inspect Case</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
