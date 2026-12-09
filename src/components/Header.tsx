"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bell,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Terminal,
} from "lucide-react";
import { NotificationItem } from "@/lib/types";

interface HeaderProps {
  geminiMode: "live" | "demo";
  darkMode: boolean;
  onToggleDarkMode: () => void;
  notifications: NotificationItem[];
  onSelectMatchFromNotification: (matchId: string) => void;
  onMarkNotificationsRead: () => void;
  consoleOpen: boolean;
  onToggleConsole: () => void;
  traceCount: number;
  onResetDemo: () => void;
  isResetting: boolean;
}

const HEADER_BTN =
  "inline-flex h-8 sm:h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 sm:px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800";

export function Header({
  geminiMode,
  darkMode,
  onToggleDarkMode,
  notifications,
  onSelectMatchFromNotification,
  onMarkNotificationsRead,
  consoleOpen,
  onToggleConsole,
  traceCount,
  onResetDemo,
  isResetting,
}: HeaderProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter((n) => !n.read).length;

  // Close the alerts dropdown on outside click or Escape.
  useEffect(() => {
    if (!notifOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        notifRef.current &&
        !notifRef.current.contains(event.target as Node)
      ) {
        setNotifOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [notifOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-white/10 dark:bg-slate-950/85">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-sm shadow-blue-500/25 ring-1 ring-white/10 shrink-0">
            <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-[13px] sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
                <span className="sm:hidden">Lost &amp; Found</span>
                <span className="hidden sm:inline">
                  The Lost &amp; Found Detective
                </span>
              </h1>
              <span
                className={`hidden md:inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                  geminiMode === "live"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                    : "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800"
                }`}
              >
                <Sparkles className="w-3 h-3" />
                {geminiMode === "live" ? "Gemini 2.5 Live" : "4-Agent Demo Mode"}
              </span>
            </div>
            <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate">
              Autonomous Multimodal &amp; Spatiotemporal Campus Recovery
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            onClick={onToggleConsole}
            aria-pressed={consoleOpen}
            className={`inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-lg border px-2 sm:px-3 text-xs font-medium transition-colors ${
              consoleOpen
                ? "bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-500"
                : "bg-white hover:bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-200 dark:border-slate-800"
            }`}
            title="Toggle Live Agent Detective Console"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Agent Console</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[11px] font-mono leading-none ${
                consoleOpen
                  ? "bg-white/20 text-white"
                  : "bg-blue-500/15 text-blue-700 dark:text-blue-300"
              }`}
            >
              {traceCount}
            </span>
          </button>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => {
                setNotifOpen((o) => !o);
                if (!notifOpen && unreadCount > 0) {
                  onMarkNotificationsRead();
                }
              }}
              className={`relative w-8 sm:w-9 px-0 ${HEADER_BTN}`}
              aria-label={
                unreadCount > 0
                  ? `Notifications, ${unreadCount} unread`
                  : "Notifications"
              }
              aria-haspopup="true"
              aria-expanded={notifOpen}
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-slate-950">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div
                role="region"
                aria-label="CoordinatorAgent alerts"
                className="fixed left-4 right-4 top-[4.25rem] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-pop z-50 overflow-hidden"
              >
                <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    CoordinatorAgent Alerts
                  </span>
                  <button
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    Close
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      No notifications yet.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          setNotifOpen(false);
                          onSelectMatchFromNotification(n.matchId);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-1">
                            {n.title}
                          </span>
                          <span className="shrink-0 text-[11px] font-mono px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            {n.confidence}%
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                          {n.message}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={onResetDemo}
            disabled={isResetting}
            className={`w-8 px-0 sm:w-auto sm:px-2.5 ${HEADER_BTN}`}
            title="Reset demo data to initial 8 seeded cases"
            aria-label="Reset demo data"
          >
            <RotateCcw
              className={`w-3.5 h-3.5 ${isResetting ? "animate-spin" : ""}`}
            />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            onClick={onToggleDarkMode}
            className={`w-8 sm:w-9 px-0 ${HEADER_BTN}`}
            aria-label={darkMode ? "Switch to light theme" : "Switch to dark theme"}
          >
            {darkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
