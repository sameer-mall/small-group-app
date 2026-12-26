export type CardState = "unsupported" | "blocked" | "on" | "off";

export function cardState(i: {
  supported: boolean;
  permission: NotificationPermission;
  subscribed: boolean;
}): CardState {
  if (!i.supported) return "unsupported";
  if (i.permission === "denied") return "blocked";
  return i.subscribed ? "on" : "off";
}

export function pushSupported(): boolean {
  if (typeof window === "undefined") return false;
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return false;
  }
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  if (!isIOS) return true;
  return window.matchMedia("(display-mode: standalone)").matches;
}

export function urlBase64ToUint8Array(base64url: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64url.length % 4)) % 4);
  const base64 = (base64url + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from(raw, (ch) => ch.charCodeAt(0));
}
