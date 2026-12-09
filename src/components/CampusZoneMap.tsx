"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Compass, MapPin, Shield } from "lucide-react";
import { CAMPUS_ZONES, CAMPUS_ZONE_LIST } from "@/lib/campusGraph";
import { CampusZoneId, MatchRecord, PublicLostFoundItem } from "@/lib/types";

const LeafletCampusMap = dynamic(() => import("./LeafletCampusMap"), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      className="w-full h-[290px] sm:h-[310px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 flex items-center justify-center text-sm text-slate-500 animate-pulse"
    >
      Loading campus map…
    </div>
  ),
});

interface CampusZoneMapProps {
  items: PublicLostFoundItem[];
  matches: MatchRecord[];
  selectedZone: CampusZoneId | "all";
  onSelectZone: (zone: CampusZoneId | "all") => void;
  onInspectItem?: (item: PublicLostFoundItem) => void;
  onOpenVerify?: (match: MatchRecord) => void;
}

export function CampusZoneMap({
  items,
  matches,
  selectedZone,
  onSelectZone,
  onInspectItem,
  onOpenVerify,
}: CampusZoneMapProps) {
  const activeZoneNode =
    selectedZone === "all" ? null : CAMPUS_ZONES[selectedZone];

  const getZoneCounts = (zoneId: CampusZoneId) => {
    const zoneItems = items.filter(
      (i) => i.zoneId === zoneId && i.status !== "Recovered"
    );
    const lost = zoneItems.filter((i) => i.type === "lost").length;
    const found = zoneItems.filter((i) => i.type === "found").length;
    return { lost, found, total: zoneItems.length };
  };

  return (
    <div className="surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
              Campus zone map
            </h2>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Select a marker or zone to filter cases and see its pickup desk.
          </p>
        </div>

        {/* Tactile Zone Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => onSelectZone("all")}
            aria-pressed={selectedZone === "all"}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all active:scale-[0.97] border ${
              selectedZone === "all"
                ? "bg-slate-900 text-white border-slate-900 shadow-sm dark:bg-blue-600 dark:border-blue-500"
                : "bg-slate-100/90 hover:bg-slate-200/80 text-slate-700 border-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-white/10"
            }`}
          >
            <span>All Zones</span>
            <span
              className={`font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded-full ${
                selectedZone === "all"
                  ? "bg-white/20 text-white"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300"
              }`}
            >
              {items.filter((i) => i.status !== "Recovered").length}
            </span>
          </button>
          {CAMPUS_ZONE_LIST.map((zone) => {
            const counts = getZoneCounts(zone.id);
            const active = selectedZone === zone.id;
            return (
              <button
                key={zone.id}
                onClick={() => onSelectZone(active ? "all" : zone.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all active:scale-[0.97] border ${
                  active
                    ? "bg-blue-600 text-white border-blue-500 shadow-sm shadow-blue-500/25 ring-2 ring-blue-500/20"
                    : "bg-white hover:bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-950/70 dark:hover:bg-slate-800/80 dark:text-slate-300 dark:border-white/10"
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: active ? "#ffffff" : zone.color }}
                />
                <span>{zone.shortName}</span>
                {counts.total > 0 && (
                  <span
                    className={`font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded-full ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {counts.total}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Interactive Leaflet Map */}
        <div className="lg:col-span-8">
          <LeafletCampusMap
            items={items}
            matches={matches}
            selectedZone={selectedZone}
            onSelectZone={onSelectZone}
            onInspectItem={onInspectItem}
            onOpenVerify={onOpenVerify}
          />
        </div>

        {/* Selected Zone Intelligence Card */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 dark:bg-slate-950/60 p-4 flex flex-col justify-between gap-3.5">
          {activeZoneNode ? (
            <>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
                    <MapPin className="w-3.5 h-3.5" />
                    Selected Campus Zone
                  </span>
                  <button
                    onClick={() => onSelectZone("all")}
                    className="text-[11px] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline"
                  >
                    Clear filter
                  </button>
                </div>
                <h3 className="mt-1.5 text-base font-bold tracking-tight text-slate-900 dark:text-white">
                  {activeZoneNode.name}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {activeZoneNode.description}
                </p>
                <p className="mt-1.5 text-[11px] font-mono text-slate-400">
                  GPS: {activeZoneNode.lat.toFixed(4)},{" "}
                  {activeZoneNode.lng.toFixed(4)}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <Shield className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Designated Handoff Desk</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {activeZoneNode.pickupDesk}
                </p>
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  Hours: {activeZoneNode.deskHours}
                </p>
              </div>
            </>
          ) : (
            <>
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  <Shield className="w-3.5 h-3.5" />
                  MatcherAgent Spatial Graph
                </span>
                <h3 className="mt-1.5 text-base font-bold tracking-tight text-slate-900 dark:text-white">
                  6 Connected Campus Zones
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  MatcherAgent scores location proximity (30% weight) using
                  walking-minute edges—so an item lost at Main Library and
                  found 1m away at Library Café scores 91% spatial confidence.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5">
                  <div className="text-[11px] text-slate-500">
                    High-Confidence
                  </div>
                  <div className="font-bold font-mono text-slate-900 dark:text-white">
                    {matches.filter((m) => m.compositeScore >= 75).length} Pairs
                    (&ge;75%)
                  </div>
                </div>
                <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5">
                  <div className="text-[11px] text-slate-500">Smart Lockers</div>
                  <div className="font-bold font-mono text-slate-900 dark:text-white">
                    3 Banks Active
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
