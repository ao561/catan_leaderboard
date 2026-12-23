"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const DISMISS_KEY = "install-hint-dismissed";

/**
 * Offers to install the app: a real "Install" button where the browser
 * supports it (Android/desktop Chrome), or Add to Home Screen instructions on
 * iPhone Safari. Hidden once installed or dismissed.
 */
export function InstallHint() {
  const [mode, setMode] = useState<"none" | "prompt" | "ios">("none");
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone || localStorage.getItem(DISMISS_KEY)) return;

    const ua = navigator.userAgent;
    const isIos = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Mac") && navigator.maxTouchPoints > 1);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- depends on browser-only APIs
    if (isIos && isSafari) setMode("ios");

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setMode("prompt");
    };
    const onInstalled = () => setMode("none");
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (mode === "none") return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setMode("none");
  };

  return (
    <>
      {/* Room at the end of the page, so everything can be scrolled clear of the hint. */}
      <div aria-hidden className="h-[calc(6rem+env(safe-area-inset-bottom))] shrink-0" />
      <div className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-50 mx-auto max-w-md">
        <div className="panel-light flex items-center gap-2.5 p-2 sm:gap-3 sm:p-3">
          <Image src="/icon-192.png" alt="" width={40} height={40} className="rounded-lg" />
          <div className="min-w-0 flex-1 text-sm leading-snug">
            <p className="font-display font-bold text-wood-dark">Install the app</p>
            {mode === "ios" ? (
              <p className="text-ink-soft">
                Tap <ShareGlyph /> <b>Share</b>, then <b>Add to Home Screen</b>.
              </p>
            ) : (
              <p className="text-ink-soft">Open it from your home screen.</p>
            )}
          </div>
          {mode === "prompt" ? (
            <button
              className="btn !px-3 !py-1.5 text-sm"
              onClick={async () => {
                if (!deferred) return;
                await deferred.prompt();
                await deferred.userChoice;
                setDeferred(null);
                dismiss(); // whatever they chose, don't ask again
              }}
            >
              Install
            </button>
          ) : null}
          <button
            onClick={dismiss}
            aria-label="Dismiss"
            className="flex h-11 w-11 shrink-0 items-center justify-center text-xl text-ink-soft hover:text-ink"
          >
            ×
          </button>
        </div>
      </div>
    </>
  );
}

function ShareGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="inline h-4 w-4 -translate-y-0.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M12 3v12M7 8l5-5 5 5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </svg>
  );
}
