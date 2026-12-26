"use client";

import { useIdentifyUser } from "@/components/use-identify-user";

export function SentryUser(user: { id: string; name: string; email: string }) {
  useIdentifyUser(user);
  return null;
}
