"use client";

import React, { useEffect, useState } from "react";

type StartLoginResponse = {
  status: string;
  vncUrl: string;
  message?: string;
};

type LoginStatusResponse = {
  connected: boolean;
};

const POLL_INTERVAL_MS = 2500;
const DEFAULT_USER_ID = process.env.NEXT_PUBLIC_LINKEDIN_DEFAULT_USER_ID ?? "";

const getPopupFeatures = () => {
  if (typeof window === "undefined") {
    return "popup=yes,width=520,height=720";
  }

  const width = 520;
  const height = 720;
  const left = Math.max(window.screenX + (window.outerWidth - width) / 2, 0);
  const top = Math.max(window.screenY + (window.outerHeight - height) / 2, 0);

  return [
    "popup=yes",
    `width=${Math.round(width)}`,
    `height=${Math.round(height)}`,
    `left=${Math.round(left)}`,
    `top=${Math.round(top)}`,
    "resizable=yes",
    "scrollbars=yes",
  ].join(",");
};

export default function Home() {
  const [userId, setUserId] = useState(DEFAULT_USER_ID);
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [loginTab, setLoginTab] = useState<Window | null>(null);
  const [isStartingLogin, setIsStartingLogin] = useState(false);
  const [isPollingStatus, setIsPollingStatus] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    DEFAULT_USER_ID
      ? `Ready to start the LinkedIn login flow for ${DEFAULT_USER_ID}.`
      : "Enter a user ID and start the LinkedIn login flow.",
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const closeLoginTab = () => {
    setLoginTab((currentTab) => {
      if (currentTab && !currentTab.closed) {
        currentTab.close();
      }

      return null;
    });
  };

  const resetSession = () => {
    closeLoginTab();
    setSessionUserId(null);
    setIsPollingStatus(false);
    setIsLoggedIn(false);
  };

  const handleStartLogin = async () => {
    const trimmedUserId = userId.trim();

    if (!trimmedUserId) {
      setErrorMessage("User ID is required.");
      return;
    }

    const blankTab = window.open("", "_blank", getPopupFeatures());

    if (!blankTab) {
      setErrorMessage("Popup blocked. Allow popups for this site and try again.");
      return;
    }

    blankTab.document.title = "Opening LinkedIn login...";
    blankTab.document.body.innerHTML =
      "<p style='font-family: sans-serif; padding: 24px;'>Opening LinkedIn login...</p>";

    setIsStartingLogin(true);
    setErrorMessage(null);
    setIsLoggedIn(false);
    setStatusMessage("Starting LinkedIn login and requesting VNC URL...");

    try {
      const response = await fetch("/api/linkedin/start-login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: trimmedUserId,
          force: true,
        }),
      });

      const data = (await response.json()) as StartLoginResponse & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || "Failed to start LinkedIn login.");
      }

      blankTab.location.href = data.vncUrl;
      setLoginTab(blankTab);
      setSessionUserId(trimmedUserId);
      setIsPollingStatus(true);
      setStatusMessage(
        data.message || "VNC session opened. Waiting for LinkedIn login...",
      );
    } catch (error) {
      blankTab.close();
      setSessionUserId(null);
      setIsPollingStatus(false);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to start login flow.",
      );
      setStatusMessage("Unable to open the LinkedIn login session.");
    } finally {
      setIsStartingLogin(false);
    }
  };

  useEffect(() => {
    if (!isPollingStatus || !sessionUserId) {
      return;
    }

    let cancelled = false;

    const pollStatus = async () => {
      if (cancelled) {
        return;
      }

      if (loginTab?.closed) {
        setLoginTab(null);
        setIsPollingStatus(false);
        setStatusMessage("Login tab was closed before the session completed.");
        return;
      }

      try {
        const response = await fetch(
          `/api/linkedin/status/${encodeURIComponent(sessionUserId)}`,
          {
            method: "GET",
            cache: "no-store",
          },
        );

        const data = (await response.json()) as LoginStatusResponse & {
          error?: string;
        };

        if (!response.ok) {
          throw new Error(data.error || "Failed to fetch login status.");
        }

        if (data.connected) {
          setIsLoggedIn(true);
          setIsPollingStatus(false);
          closeLoginTab();
          setStatusMessage("LinkedIn login confirmed. Closed the VNC tab.");
        }
      } catch (error) {
        setIsPollingStatus(false);
        setErrorMessage(
          error instanceof Error ? error.message : "Failed to check login status.",
        );
        setStatusMessage("Stopped polling because status checks failed.");
      }
    };

    void pollStatus();
    const intervalId = window.setInterval(() => {
      void pollStatus();
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [isPollingStatus, loginTab, sessionUserId]);

  useEffect(() => {
    return () => {
      closeLoginTab();
    };
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 py-16 text-slate-50">
      <section className="w-full max-w-2xl rounded-3xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl shadow-cyan-950/40 backdrop-blur">
        <div className="space-y-3">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-cyan-300">
            Sample Browser
          </p>
          <h1 className="text-3xl font-semibold text-white">
            LinkedIn VNC login flow
          </h1>
          <p className="text-sm leading-6 text-slate-300">
            This page starts the LinkedIn login flow through Next.js API routes,
            opens the returned VNC URL in a small popup window, checks login
            status every 2.5 seconds, and closes that window as soon as the
            backend confirms the user is connected.
          </p>
        </div>

        <div className="mt-8 space-y-4">
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-200">User ID</span>
            <input
              value={userId}
              onChange={(event) => setUserId(event.target.value)}
              placeholder={DEFAULT_USER_ID || "Enter LinkedIn user ID"}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400"
            />
          </label>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              onClick={handleStartLogin}
              disabled={isStartingLogin || isPollingStatus}
              className="rounded-xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isStartingLogin
                ? "Starting..."
                : isPollingStatus
                  ? "Waiting for login..."
                  : "Start LinkedIn Login"}
            </button>
            <button
              onClick={resetSession}
              disabled={!loginTab && !isPollingStatus && !sessionUserId}
              className="rounded-xl border border-rose-500/50 px-4 py-3 text-sm font-semibold text-rose-200 transition hover:border-rose-400 hover:text-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Reset Session
            </button>
          </div>
        </div>

        <div className="mt-8 grid gap-3 rounded-2xl border border-slate-800 bg-slate-950/70 p-5 text-sm text-slate-300">
          <div className="flex items-center justify-between gap-4">
            <span>Active user</span>
            <span className="font-medium text-white">
              {sessionUserId || "No active session"}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span>Login window</span>
            <span className="font-medium text-white">
              {loginTab && !loginTab.closed ? "Opened" : "Not open"}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span>Status polling</span>
            <span
              className={`font-medium ${
                isPollingStatus ? "text-amber-300" : "text-slate-100"
              }`}
            >
              {isPollingStatus ? "Running" : "Stopped"}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span>Logged in</span>
            <span
              className={`font-medium ${
                isLoggedIn ? "text-emerald-300" : "text-slate-100"
              }`}
            >
              {isLoggedIn ? "Confirmed" : "Not confirmed"}
            </span>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 text-slate-300">
            <p className="font-medium text-white">Status</p>
            <p className="mt-2 leading-6">{statusMessage}</p>
            {errorMessage ? (
              <p className="mt-2 leading-6 text-rose-300">{errorMessage}</p>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}
