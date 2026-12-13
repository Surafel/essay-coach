import { useEffect, useState } from "react";

export type InstallPlatform =
  | "installed" // already running as an installed app
  | "prompt" // Chrome / Edge / Samsung Internet: the browser can show its own install dialog
  | "ios" // iPhone / iPad Safari: Share → Add to Home Screen
  | "ios-other" // iOS browser that can't install (older Chrome/Firefox on iOS)
  | "mac-safari" // Safari 17+ on macOS: File → Add to Dock
  | "firefox-android" // Firefox on Android: menu → Install
  | "unsupported"; // e.g. Firefox desktop

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

// The event can fire before React mounts, so capture it as early as possible.
let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    notify();
  });
}

export function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function detectPlatform(): InstallPlatform {
  if (isStandalone()) return "installed";
  if (deferred) return "prompt";
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac, so also check for touch support.
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (isIOS) {
    // iOS 16.4+ lets other browsers add to the home screen too, but Safari is the reliable path.
    return /CriOS|FxiOS|EdgiOS/.test(ua) ? "ios-other" : "ios";
  }
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua)) return "mac-safari";
  if (/Android/.test(ua) && /Firefox/.test(ua)) return "firefox-android";
  if (/Chrome|Chromium|Edg|SamsungBrowser/.test(ua)) return "prompt"; // prompt may arrive later
  return "unsupported";
}

/** Current install situation, kept up to date as the browser's install prompt becomes available. */
export function useInstall() {
  const [platform, setPlatform] = useState<InstallPlatform>(detectPlatform);
  useEffect(() => {
    const update = () => setPlatform(detectPlatform());
    listeners.add(update);
    const mq = window.matchMedia("(display-mode: standalone)");
    mq.addEventListener("change", update);
    return () => {
      listeners.delete(update);
      mq.removeEventListener("change", update);
    };
  }, []);

  const install = deferred
    ? async () => {
        const evt = deferred!;
        await evt.prompt();
        await evt.userChoice;
        deferred = null;
        notify();
      }
    : null;

  return { platform, install };
}
