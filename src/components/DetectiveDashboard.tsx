"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronRight,
  Eye,
  MapPin,
  PackagePlus,
  SearchX,
  ShieldCheck,
  Sparkles,
  Ticket,
  X,
} from "lucide-react";
import type { AssistantAction } from "@/agents/assistantAgent";
import { CampusZoneMap } from "@/components/CampusZoneMap";
import { DetectiveAssistant } from "@/components/DetectiveAssistant";
import { DetectiveConsole } from "@/components/DetectiveConsole";
import { Header } from "@/components/Header";
import { ItemDetailModal } from "@/components/ItemDetailModal";
import { MatchFeed } from "@/components/MatchFeed";
import { MetricsBar } from "@/components/MetricsBar";
import { SmartIntakeModal } from "@/components/SmartIntakeModal";
import { VerificationModal } from "@/components/VerificationModal";
import {
  AgentTraceEvent,
  CampusZoneId,
  DashboardMetrics,
  ItemType,
  MatchRecord,
  NotificationItem,
  PublicLostFoundItem,
  VerificationSession,
} from "@/lib/types";

export interface DashboardPayload {
  items: PublicLostFoundItem[];
  matches: MatchRecord[];
  traces: AgentTraceEvent[];
  notifications: NotificationItem[];
  verifications: Record<string, VerificationSession>;
  metrics: DashboardMetrics;
}

const PIPELINE_STEPS = [
  { name: "VisionAgent", detail: "Reads photos & masks PII", icon: Eye },
  { name: "MatcherAgent", detail: "Scores proximity & time", icon: MapPin },
  { name: "VerifierAgent", detail: "Guards ownership claims", icon: ShieldCheck },
  { name: "CoordinatorAgent", detail: "Issues pickup passes", icon: Ticket },
];

export function DetectiveDashboard({
  initialDashboard,
}: {
  initialDashboard: DashboardPayload;
}) {
  const [dashboard, setDashboard] =
    useState<DashboardPayload>(initialDashboard);
  const [darkMode, setDarkMode] = useState(false);
  const [selectedZone, setSelectedZone] = useState<CampusZoneId | "all">("all");
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [pipelineRunning, setPipelineRunning] = useState(false);
  const [highlightedRunId, setHighlightedRunId] = useState<string | null>(null);
  const [intakeMode, setIntakeMode] = useState<ItemType | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verifyMatch, setVerifyMatch] = useState<MatchRecord | null>(null);
  const [inspectItem, setInspectItem] = useState<PublicLostFoundItem | null>(
    null
  );
  const [isResetting, setIsResetting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  };

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  // The saved/system theme is applied before first paint by a script in
  // layout.tsx; here we just sync React state with whatever it chose.
  useEffect(() => {
    setDarkMode(document.documentElement.classList.contains("dark"));
  }, []);

  const handleToggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("lf-theme", next ? "dark" : "light");
    } catch {
      // Storage can be unavailable (private mode); the theme still switches.
    }
  };

  const handleSubmitItem = async (payload: {
    type: ItemType;
    title: string;
    description: string;
    zoneId: CampusZoneId;
    subLocation: string;
    timestamp: string;
    imageDataUrl?: string;
    fileName?: string;
    privateProofDetail?: string;
    reporterAlias?: string;
  }) => {
    setIsSubmitting(true);
    setPipelineRunning(true);
    setConsoleOpen(true);
    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.dashboard) setDashboard(data.dashboard);
        const firstTraceRunId = data.traces?.[0]?.runId ?? null;
        setHighlightedRunId(firstTraceRunId);
        setIntakeMode(null);

        if (data.matches?.length > 0 && data.matches[0].compositeScore >= 75) {
          showToast(
            `Match Alert! ${data.matches[0].compositeScore}% match detected by MatcherAgent & CoordinatorAgent.`
          );
        } else {
          showToast(
            `Case #${data.item?.caseCode} logged and scanned across all 6 campus zones.`
          );
        }
      }
    } finally {
      setIsSubmitting(false);
      setPipelineRunning(false);
    }
  };

  const handleResetDemo = async () => {
    setIsResetting(true);
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        if (data.dashboard) setDashboard(data.dashboard);
        setSelectedZone("all");
        setHighlightedRunId(null);
        showToast("Demo environment restored to initial 8 seeded campus cases.");
      }
    } finally {
      setIsResetting(false);
    }
  };

  const handleMarkNotificationsRead = async () => {
    await fetch("/api/items", { method: "PATCH" });
    setDashboard((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({
        ...n,
        read: true,
      })),
    }));
  };

  const handleSelectMatchFromNotification = (matchId: string) => {
    const foundMatch = dashboard.matches.find((m) => m.id === matchId);
    if (foundMatch) setVerifyMatch(foundMatch);
  };

  const handleInspectMatchTrace = (match: MatchRecord) => {
    setConsoleOpen(true);
    const related = dashboard.traces.find((t) => t.relatedMatchId === match.id);
    setHighlightedRunId(related?.runId ?? null);
  };

  const handleAssistantAction = (action: AssistantAction) => {
    if (action.type === "open_intake_lost") {
      setIntakeMode("lost");
    } else if (action.type === "open_intake_found") {
      setIntakeMode("found");
    } else if (action.type === "open_verify") {
      const m = dashboard.matches.find((x) => x.id === action.matchId);
      if (m) setVerifyMatch(m);
    } else if (action.type === "inspect_item") {
      const item = dashboard.items.find((x) => x.id === action.itemId);
      if (item) setInspectItem(item);
    } else if (action.type === "filter_zone") {
      setSelectedZone(action.zoneId);
    } else if (action.type === "open_console") {
      setConsoleOpen(true);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Header
        geminiMode={dashboard.metrics.geminiMode}
        darkMode={darkMode}
        onToggleDarkMode={handleToggleDarkMode}
        notifications={dashboard.notifications}
        onSelectMatchFromNotification={handleSelectMatchFromNotification}
        onMarkNotificationsRead={handleMarkNotificationsRead}
        consoleOpen={consoleOpen}
        onToggleConsole={() => setConsoleOpen((o) => !o)}
        traceCount={dashboard.traces.length}
        onResetDemo={handleResetDemo}
        isResetting={isResetting}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-4 right-4 sm:left-auto sm:right-5 z-50 sm:max-w-sm animate-toast-in rounded-xl border border-slate-700/60 bg-slate-900 text-white pl-4 pr-2 py-3 shadow-pop flex items-start gap-2.5 text-sm"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span className="flex-1 leading-snug">{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <main
        id="main-content"
        className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4 pb-24 sm:pb-20 space-y-4"
      >
        <motion.section
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="surface relative overflow-hidden rounded-2xl"
        >
          <div
            aria-hidden
            className="campus-grid-bg hero-grid pointer-events-none absolute inset-0"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl dark:bg-blue-500/20"
          />

          <div className="relative flex flex-col gap-4 px-5 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <span className="eyebrow text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/70 border border-blue-200/80 dark:border-blue-400/25 px-2.5 py-0.5 rounded-full">
                <Sparkles className="w-3 h-3" />
                4-Agent AI Pipeline
              </span>
              <h2 className="mt-2 text-xl sm:text-2xl font-extrabold tracking-tight text-balance text-slate-900 dark:text-white">
                Reuniting lost belongings with multimodal AI &amp; zero-trust
                verification
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Report what you lost or found. Our agents match items across
                campus by look, place, and time—then verify real ownership
                before handoff.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row lg:flex-col lg:w-56 shrink-0">
              <button
                onClick={() => setIntakeMode("lost")}
                className="group inline-flex flex-1 items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white text-sm font-bold ring-1 ring-white/15 shadow-sm shadow-rose-500/25 hover:shadow-[0_0_24px_-4px_rgba(244,63,94,0.65)] transition-all"
              >
                <SearchX className="w-4 h-4 transition-transform group-hover:scale-110" />
                <span>I Lost Something</span>
              </button>
              <button
                onClick={() => setIntakeMode("found")}
                className="group inline-flex flex-1 items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-sm font-bold ring-1 ring-white/15 shadow-sm shadow-emerald-500/25 hover:shadow-[0_0_24px_-4px_rgba(16,185,129,0.65)] transition-all"
              >
                <PackagePlus className="w-4 h-4 transition-transform group-hover:scale-110" />
                <span>I Found Something</span>
              </button>
            </div>
          </div>

          {/* Interactive Connected 4-Agent Pipeline Strip */}
          <ol className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-slate-200/80 dark:border-white/10 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-white/10 bg-slate-50/70 dark:bg-slate-950/40">
            {PIPELINE_STEPS.map((step, idx) => {
              const StepIcon = step.icon;
              return (
                <li key={step.name} className="relative">
                  <button
                    type="button"
                    onClick={() => setConsoleOpen(true)}
                    className="group w-full h-full flex items-center justify-between gap-2 px-4 py-3 text-left hover:bg-white/90 dark:hover:bg-slate-900/70 transition-colors"
                    title={`Inspect ${step.name} trace in Agent Console`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 ring-1 ring-slate-200 group-hover:ring-blue-400/60 group-hover:scale-105 transition-all dark:bg-slate-900 dark:text-blue-400 dark:ring-white/15">
                        <StepIcon className="w-4 h-4" />
                        <span className="absolute -top-1.5 -left-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold font-mono leading-none text-white dark:bg-blue-600">
                          {idx + 1}
                        </span>
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {step.name}
                          </span>
                          <span
                            className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                              pipelineRunning
                                ? "bg-blue-400 animate-ping"
                                : "bg-emerald-500"
                            }`}
                          />
                        </div>
                        <div className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                          {step.detail}
                        </div>
                      </div>
                    </div>

                    {idx < PIPELINE_STEPS.length - 1 && (
                      <ChevronRight
                        aria-hidden
                        className="hidden lg:block w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all shrink-0"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </motion.section>

        <MetricsBar metrics={dashboard.metrics} />

        <CampusZoneMap
          items={dashboard.items}
          matches={dashboard.matches}
          selectedZone={selectedZone}
          onSelectZone={setSelectedZone}
          onInspectItem={(item) => setInspectItem(item)}
          onOpenVerify={(match) => setVerifyMatch(match)}
        />

        <MatchFeed
          items={dashboard.items}
          matches={dashboard.matches}
          selectedZone={selectedZone}
          onOpenVerify={(match) => setVerifyMatch(match)}
          onInspectItem={(item) => setInspectItem(item)}
          onInspectMatchTrace={handleInspectMatchTrace}
        />
      </main>

      <DetectiveConsole
        traces={dashboard.traces}
        isRunning={pipelineRunning}
        isOpen={consoleOpen}
        onClose={() => setConsoleOpen(false)}
        highlightedRunId={highlightedRunId}
      />

      <SmartIntakeModal
        mode={intakeMode ?? "lost"}
        isOpen={intakeMode !== null}
        onClose={() => setIntakeMode(null)}
        onSubmitted={handleSubmitItem}
        isSubmitting={isSubmitting}
      />

      <VerificationModal
        match={verifyMatch}
        lostItem={dashboard.items.find(
          (i) => i.id === verifyMatch?.lostItemId
        )}
        foundItem={dashboard.items.find(
          (i) => i.id === verifyMatch?.foundItemId
        )}
        existingSession={
          verifyMatch ? dashboard.verifications[verifyMatch.id] : undefined
        }
        onClose={() => setVerifyMatch(null)}
        onDashboardUpdated={(payload) =>
          setDashboard(payload as DashboardPayload)
        }
      />

      <ItemDetailModal
        item={inspectItem}
        traces={dashboard.traces}
        onClose={() => setInspectItem(null)}
      />

      <DetectiveAssistant
        geminiMode={dashboard.metrics.geminiMode}
        onAction={handleAssistantAction}
        selectedZone={selectedZone}
      />
    </div>
  );
}
