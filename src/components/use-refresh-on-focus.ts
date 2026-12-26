import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { refreshIfOnline } from "@/components/refresh-if-online";

export function useRefreshOnFocus() {
  const router = useRouter();

  useEffect(() => {
    const refresh = () => refreshIfOnline(router);
    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [router]);
}
