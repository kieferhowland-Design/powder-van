/** Works out how this browser can add the app to the home screen. */
export type InstallKind = "installed" | "prompt" | "ios-safari" | "ios-other" | "in-app" | "android-menu" | "desktop";

interface BeforeInstallPromptEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
let deferred: BeforeInstallPromptEvent | null = null;
const subs = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e as BeforeInstallPromptEvent; subs.forEach(f => f()); });
  window.addEventListener("appinstalled", () => { deferred = null; subs.forEach(f => f()); });
}
export const onInstallChange = (f: () => void) => { subs.add(f); return () => subs.delete(f); };

export function installKind(ua = navigator.userAgent): InstallKind {
  const standalone = matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
  if (standalone) return "installed";
  if (deferred) return "prompt";
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  // Browsers built into other apps (Claude, Google, Instagram, Facebook, Gmail...) can't install web apps.
  const inApp = /FBAN|FBAV|Instagram|Line\/|GSA\/|Snapchat|LinkedInApp|Twitter|Claude|; wv\)/i.test(ua);
  if (inApp) return "in-app";
  if (ios) return /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? "ios-other" : "ios-safari";
  if (/Android/.test(ua)) return "android-menu";
  return "desktop";
}

export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  await deferred.prompt();
  const { outcome } = await deferred.userChoice;
  deferred = null; subs.forEach(f => f());
  return outcome === "accepted";
}
