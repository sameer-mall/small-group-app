"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { backTarget, nextJourney } from "@/lib/journey";

export function BackBar() {
  const pathname = usePathname();
  const [journey, setJourney] = useState(() => [pathname]);

  if (journey.at(-1) !== pathname) {
    setJourney(nextJourney(journey, pathname));
  }

  const back = backTarget(journey);
  if (!back) return null;

  return (
    <header className="-mb-3 flex h-11 items-center px-6 pt-2">
      <Link
        href={back.href}
        aria-label={back.label === "Back" ? "Back" : `Back to ${back.label}`}
        className={cn(
          buttonVariants({ variant: "secondary", size: "pill" }),
          "gap-1 py-0 pr-2.5 pl-1.5 text-[13px]",
        )}
      >
        <ChevronLeft className="size-3.5" />
        {back.label}
      </Link>
    </header>
  );
}
