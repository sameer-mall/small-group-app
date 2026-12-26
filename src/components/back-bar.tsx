"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { backTarget, nextJourney } from "@/lib/journey";

const ROW = "pt-5 flex h-15 items-center";

export function BackBar() {
  const pathname = usePathname();
  const [journey, setJourney] = useState(() => [pathname]);

  if (journey.at(-1) !== pathname) {
    setJourney(nextJourney(journey, pathname));
  }

  const back = backTarget(journey);
  if (!back) return null;

  return (
    <header className={`${ROW} -mb-1 px-5`}>
      <Link
        href={back.href}
        aria-label={back.label === "Back" ? "Back" : `Back to ${back.label}`}
        className={buttonVariants({ variant: "quiet", size: "icon" })}
      >
        <ChevronLeft />
      </Link>
    </header>
  );
}

export function BackRowAction({ children }: { children: ReactNode }) {
  return <div className={`${ROW} absolute top-0 right-5`}>{children}</div>;
}
