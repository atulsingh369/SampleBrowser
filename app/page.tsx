"use client";

import React, { useEffect, useState } from "react";

export default function Home() {
  const [newTab, setNewTab] = useState<Window | null>(null);
  const [shouldCloseTab, setShouldCloseTab] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);

  const handleOpenTab = () => {
    console.log("handleOpenTab");
    if (typeof window !== "undefined") {
      const openedTab = window.open("https://react.dev", "_blank");

      if (openedTab) {
        setNewTab(openedTab);
        setShouldCloseTab(false);
        setSecondsRemaining(3);
      }
    }
  };

  const handleCloseTab = () => {
    if (newTab && !newTab.closed) {
      newTab.close();
    }

    setNewTab(null);
    setShouldCloseTab(false);
    setSecondsRemaining(null);
  };

  useEffect(() => {
    if (!newTab || shouldCloseTab || secondsRemaining === null) {
      return;
    }

    const timer = window.setTimeout(() => {
      setSecondsRemaining((current) => {
        if (current === null) {
          return null;
        }

        if (current <= 1) {
          setShouldCloseTab(true);
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [newTab, shouldCloseTab, secondsRemaining]);

  useEffect(() => {
    if (!shouldCloseTab) {
      return;
    }

    if (newTab && !newTab.closed) {
      newTab.close();
    }

    setNewTab(null);
    setShouldCloseTab(false);
    setSecondsRemaining(null);
  }, [newTab, shouldCloseTab]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 py-16 text-slate-50">
      <section className="w-full max-w-xl rounded-3xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl shadow-cyan-950/40 backdrop-blur">
        <div className="space-y-3">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-cyan-300">
            Sample Browser
          </p>
          <h1 className="text-3xl font-semibold text-white">
            Open a tab and close it when the flag turns true
          </h1>
          <p className="text-sm leading-6 text-slate-300">
            This page opens <span className="font-medium text-white">react.dev</span>{" "}
            in a new tab. A timer flips a boolean flag after 5 seconds, and a{" "}
            <code className="rounded bg-slate-800 px-2 py-1 text-cyan-200">
              useEffect
            </code>{" "}
            closes the tab immediately.
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            onClick={handleOpenTab}
            className="rounded-xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
          >
            Open New Tab
          </button>
          <button
            onClick={() => setShouldCloseTab(true)}
            disabled={!newTab}
            className="rounded-xl border border-slate-700 px-4 py-3 text-sm font-semibold text-slate-100 transition hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Set Close Flag = true
          </button>
          <button
            onClick={handleCloseTab}
            disabled={!newTab}
            className="rounded-xl border border-rose-500/50 px-4 py-3 text-sm font-semibold text-rose-200 transition hover:border-rose-400 hover:text-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Close Opened Tab
          </button>
        </div>

        <div className="mt-8 grid gap-3 rounded-2xl border border-slate-800 bg-slate-950/70 p-5 text-sm text-slate-300">
          <div className="flex items-center justify-between gap-4">
            <span>Tab status</span>
            <span className="font-medium text-white">
              {newTab ? "Opened" : "Not open"}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span>Close flag</span>
            <span
              className={`font-medium ${
                shouldCloseTab ? "text-emerald-300" : "text-amber-300"
              }`}
            >
              {String(shouldCloseTab)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span>Timer</span>
            <span className="font-medium text-white">
              {secondsRemaining === null ? "Idle" : `${secondsRemaining}s`}
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
