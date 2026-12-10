"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LAUNCH_CACHE, REFRESH_COPY, servedFromCopy } from "@/lib/launch-copy";

// The page's half of launch copies (src/lib/launch-copy.ts). Mounted once,
// in the (app) layout, for a signed-in member.
//
// On load: if the service worker answered with the home screen as it was last
// time, ask the server for it as it is now. router.refresh() swaps the new
// data in place, keeping what's on screen until it arrives.
//
// Its children are the layout's popups (What's new, the passkey offer). A
// copy carries them as they stood when it was saved, so one the member has
// dismissed since would open again. They wait until the screen is known to
// be current: straight away when the network answered, and on a copy once the
// refresh has landed (the transition around it is no longer pending).
//
// On leaving the app: have the service worker save the home screen as it now
// stands, so the next launch opens on what the member last saw, not on what
// the launch before it saw.
export function LaunchCopy({ children }: { children: ReactNode }) {
  const router = useRouter();
  // null until the service worker's note has been read.
  const [loadedFrom, setLoadedFrom] = useState<"network" | "copy" | null>(null);
  const [refreshing, startRefresh] = useTransition();

  useEffect(() => {
    let mounted = true;
    const check =
      "caches" in window
        ? caches
            .open(LAUNCH_CACHE)
            .then((store) => servedFromCopy(store, window.location.pathname))
            // Can't tell. Refreshing a screen that was already current costs
            // one request; not refreshing a copy leaves an old screen up.
            .catch(() => true)
        : Promise.resolve(false);
    check.then((copy) => {
      if (!mounted) return;
      setLoadedFrom(copy ? "copy" : "network");
      if (copy) startRefresh(() => router.refresh());
    });

    const onVisibility = () => {
      if (document.visibilityState !== "hidden") return;
      navigator.serviceWorker?.controller?.postMessage({ type: REFRESH_COPY });
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      mounted = false;
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [router]);

  const current = loadedFrom === "network" || (loadedFrom === "copy" && !refreshing);
  return current ? children : null;
}
