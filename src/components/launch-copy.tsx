"use client";

import type { ReactNode } from "react";
import { useLaunchCopy } from "@/components/use-launch-copy";

export function LaunchCopy({ children }: { children: ReactNode }) {
  const { current } = useLaunchCopy();
  return current ? children : null;
}
