"use client";

import { useSyncExternalStore } from "react";

// The local date never changes while the page is mounted, so there is nothing
// to subscribe to; React only needs a valid unsubscribe back.
function subscribeToNothing() {
  return () => {};
}

function getLocalToday() {
  return new Date().toLocaleDateString("en-CA");
}

// "Today" differs between the server and the viewer: the host runs UTC, which
// is already a day ahead of members in the Americas by evening, so a
// server-computed cutoff would drop that evening's meeting into Past while the
// group was still in it. useSyncExternalStore is React's primitive for exactly
// this shape: getServerSnapshot supplies the value hydration must match,
// getSnapshot supplies the browser's real local date, and React re-renders once
// if they differ. "en-CA" formats as YYYY-MM-DD, the same shape meeting dates
// are stored in, so comparisons are plain string comparisons.
export function useToday(serverToday: string): string {
  return useSyncExternalStore(subscribeToNothing, getLocalToday, () => serverToday);
}
