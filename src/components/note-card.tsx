"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { useAutosavedNote } from "@/components/use-autosaved-note";
import type { SaveStatus } from "@/lib/autosave";
import { cn } from "@/lib/utils";

const STATUS_COPY: Record<SaveStatus, string> = {
  idle: "",
  saving: "Saving…",
  saved: "Saved just now",
  error: "Not saved yet",
};

export function NoteCard({
  initialBody,
  save,
  emptyStatus,
}: {
  initialBody: string;
  save: (body: string) => Promise<{ saved: boolean }>;
  emptyStatus?: string;
}) {
  const { body, status, onChange, onFocus, onBlur } = useAutosavedNote({ initialBody, save });
  const blankHere = emptyStatus !== undefined && body.trim() === "";

  return (
    <section className="bg-card rounded-card shadow-card flex flex-col gap-2.5 p-[18px]">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-serif text-[19px] font-semibold">My note</h2>
        <span
          role="status"
          className={cn(
            "text-xs",
            status === "error" && !blankHere ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {blankHere ? emptyStatus : STATUS_COPY[status]}
        </span>
      </div>
      <textarea
        aria-label="My note"
        placeholder="Tap to start a private note…"
        value={body}
        onChange={(event) => onChange(event.target.value)}
        onFocus={onFocus}
        onBlur={onBlur}
        maxLength={10000}
        rows={3}
        className="text-prayer placeholder:text-tertiary field-sizing-content min-h-[72px] w-full resize-none scroll-mb-28 bg-transparent text-[16px] leading-[1.55] break-words outline-none"
      />
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="text-tertiary">{body.trim() ? "Only you can see this" : ""}</span>
        <Link
          href="/notes"
          className={buttonVariants({ variant: "secondary", size: "pill" })}
        >
          See all my notes ›
        </Link>
      </div>
    </section>
  );
}
