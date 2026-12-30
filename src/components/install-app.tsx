"use client";

import { Download, Share, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

const DISMISS_KEY = "fm_install_dismissed";

/** Registers the service worker once the page has loaded. */
export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    const go = () => navigator.serviceWorker.register("/sw.js").catch(() => {});
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
  }, []);
  return null;
}

function useInstall() {
  const [prompt, setPrompt] = useState<PromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(true);
  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const t = setTimeout(() => {
      setInstalled(standalone);
      setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone);
    }, 0);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as PromptEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      clearTimeout(t);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  return { prompt, ios, installed, clear: () => setPrompt(null) };
}

/**
 * "Install the app" call to action. On Android/Chrome it opens the system
 * install dialog; on iPhone (no such dialog) it shows the Share steps.
 */
export function InstallApp({ variant = "banner", className }: { variant?: "banner" | "button"; className?: string }) {
  const { prompt, ios, installed, clear } = useInstall();
  const [dismissed, setDismissed] = useState(true);
  const [showIos, setShowIos] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        setDismissed(localStorage.getItem(DISMISS_KEY) === "1");
      } catch {
        setDismissed(false);
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  if (installed || (!prompt && !ios)) return null;
  if (variant === "banner" && dismissed) return null;

  async function install() {
    if (prompt) {
      await prompt.prompt();
      await prompt.userChoice;
      clear();
    } else setShowIos(true);
  }
  function dismiss() {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {}
  }

  return (
    <>
      {variant === "button" ? (
        <button type="button" onClick={install} className={cn("btn-gold", className)}>
          <Download className="size-4" /> Install the app
        </button>
      ) : (
        <div className={cn("flex items-center gap-3 rounded-2xl bg-brand-900 p-3 pr-2 text-white shadow-lg ring-1 ring-white/10", className)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" className="size-11 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">Install Faleke Field</p>
            <p className="text-xs text-white/70">Opens like an app, works on weak network.</p>
          </div>
          <button type="button" onClick={install} className="rounded-xl bg-gold-500 px-3.5 py-2 text-sm font-bold text-brand-950">Install</button>
          <button type="button" onClick={dismiss} aria-label="Not now" className="rounded-lg p-1.5 text-white/60 hover:bg-white/10"><X className="size-4" /></button>
        </div>
      )}
      {showIos && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/50 p-3" role="dialog" aria-modal="true" aria-label="Install on iPhone" onClick={() => setShowIos(false)}>
          <div className="w-full rounded-3xl bg-card p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-foreground shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <p className="text-lg font-bold text-brand-900">Add to your Home Screen</p>
            <ol className="mt-3 space-y-3 text-sm">
              <li className="flex items-center gap-3"><span className="grid size-7 place-items-center rounded-full bg-primary-soft font-bold text-primary">1</span>Tap <Share className="inline size-4 text-primary" /> <b>Share</b> at the bottom of Safari.</li>
              <li className="flex items-center gap-3"><span className="grid size-7 place-items-center rounded-full bg-primary-soft font-bold text-primary">2</span>Choose <b>Add to Home Screen</b>.</li>
              <li className="flex items-center gap-3"><span className="grid size-7 place-items-center rounded-full bg-primary-soft font-bold text-primary">3</span>Tap <b>Add</b>. Open Faleke Field from your Home Screen.</li>
            </ol>
            <button type="button" onClick={() => setShowIos(false)} className="btn-primary mt-5 w-full">Got it</button>
          </div>
        </div>
      )}
    </>
  );
}
