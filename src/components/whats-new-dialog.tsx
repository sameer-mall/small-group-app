"use client";

import { useState } from "react";
import Link from "next/link";
import { BottomSheet, SheetActions } from "@/components/bottom-sheet";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { markWhatsNewSeenAction } from "@/app/(app)/group/actions";
import type { Release } from "@/lib/whats-new";
import { formatMeetingDate } from "@/lib/utils";

export function WhatsNewDialog({
  releases,
  newestId,
  hasMore,
}: {
  releases: Release[];
  newestId: number;
  hasMore: boolean;
}) {
  const [dismissedThrough, setDismissedThrough] = useState(0);
  const open = releases.length > 0 && newestId > dismissedThrough;

  function dismiss() {
    setDismissedThrough(newestId);
    markWhatsNewSeenAction(newestId).catch(() => undefined);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) dismiss();
      }}
    >
      <BottomSheet title="What's new" description="Here's what changed since you last looked.">
        <ul className="divide-divider flex flex-col divide-y">
          {releases.map((release) => (
            <li key={release.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-strong min-w-0 font-semibold break-words">
                  {release.title}
                </span>
                <span className="text-muted-foreground shrink-0 text-xs">
                  {formatMeetingDate(release.date, { month: "short", day: "numeric" })}
                </span>
              </div>
              <p className="text-muted-foreground text-sm leading-normal">{release.body}</p>
            </li>
          ))}
        </ul>
        <SheetActions>
          {hasMore && (
            <Link href="/settings/whats-new" onClick={dismiss} className={buttonVariants({ variant: "quiet" })}>
              See all updates
            </Link>
          )}
          <Button type="button" onClick={dismiss}>
            Got it
          </Button>
        </SheetActions>
      </BottomSheet>
    </Dialog>
  );
}
