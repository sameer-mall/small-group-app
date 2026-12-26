"use client";

import { useToday } from "@/components/use-client-value";
import { useRefreshEvery } from "@/components/use-refresh-every";
import { daysBetween } from "@/lib/utils";

export function RefreshWhileOpen({
  meetingDate,
  serverToday,
  intervalMs = 5000,
}: {
  meetingDate: string;
  serverToday: string;
  intervalMs?: number;
}) {
  const today = useToday(serverToday);
  useRefreshEvery(intervalMs, Math.abs(daysBetween(meetingDate, today)) <= 1);
  return null;
}
