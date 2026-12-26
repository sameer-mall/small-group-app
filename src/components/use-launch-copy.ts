import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LAUNCH_CACHE, REFRESH_COPY, servedFromCopy } from "@/lib/launch-copy";

function openedFromCopy(): Promise<boolean> {
  if (!("caches" in window)) return Promise.resolve(false);
  return caches
    .open(LAUNCH_CACHE)
    .then((store) => servedFromCopy(store, window.location.pathname))
    .catch(() => true);
}

function saveCopyWhenHidden() {
  if (document.visibilityState !== "hidden" || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker.controller?.postMessage({ type: REFRESH_COPY });
}

export function useLaunchCopy(): { current: boolean } {
  const router = useRouter();
  const [loadedFrom, setLoadedFrom] = useState<"network" | "copy" | null>(null);
  const [refreshing, startRefresh] = useTransition();

  useEffect(() => {
    let mounted = true;
    void openedFromCopy().then((copy) => {
      if (!mounted) return;
      setLoadedFrom(copy ? "copy" : "network");
      if (copy) startRefresh(() => router.refresh());
    });
    document.addEventListener("visibilitychange", saveCopyWhenHidden);
    return () => {
      mounted = false;
      document.removeEventListener("visibilitychange", saveCopyWhenHidden);
    };
  }, [router]);

  return { current: loadedFrom === "network" || (loadedFrom === "copy" && !refreshing) };
}
