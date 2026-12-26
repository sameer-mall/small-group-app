import type { useRouter } from "next/navigation";

export function refreshIfOnline(router: ReturnType<typeof useRouter>) {
  if (navigator.onLine) router.refresh();
}
