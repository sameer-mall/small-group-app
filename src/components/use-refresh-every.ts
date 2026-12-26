import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { refreshIfOnline } from "@/components/refresh-if-online";

export function useRefreshEvery(intervalMs: number, enabled: boolean) {
  const router = useRouter();

  useEffect(() => {
    if (!enabled) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") refreshIfOnline(router);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [router, intervalMs, enabled]);
}
