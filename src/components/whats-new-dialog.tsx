"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-serif text-xl font-semibold">What&apos;s new</DialogTitle>
          <DialogDescription>Here&apos;s what changed since you last looked.</DialogDescription>
        </DialogHeader>
        <ul className="divide-border flex flex-col divide-y">
          {releases.map((release) => (
            <li key={release.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-strong min-w-0 font-semibold break-words">
                  {release.title}
                </span>
                <span className="text-tertiary shrink-0 text-xs">
                  {formatMeetingDate(release.date, { month: "short", day: "numeric" })}
                </span>
              </div>
              <p className="text-muted-foreground text-sm leading-normal">{release.body}</p>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2">
          {hasMore && (
            <Link
              href="/settings/whats-new"
              onClick={dismiss}
              className={buttonVariants({ variant: "outline", size: "block" })}
            >
              See all updates
            </Link>
          )}
          <Button type="button" size="block" onClick={dismiss}>
            Got it
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
