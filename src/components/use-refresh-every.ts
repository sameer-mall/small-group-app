import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function useRefreshEvery(intervalMs: number, enabled: boolean) {
  const router = useRouter();

  useEffect(() => {
    if (!enabled) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [router, intervalMs, enabled]);
}
