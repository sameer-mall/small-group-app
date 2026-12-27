"use client";

import { ListCard, ListLink } from "@/components/list-card";
import { OnlyYou } from "@/components/only-you";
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
    <section>
      <ListCard>
        <li className="flex flex-col gap-2 pt-3.5 pb-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-baseline gap-2">
              <h2 className="font-serif text-xl font-semibold tracking-[-0.01em]">Note</h2>
              <span
                role="status"
                className={cn(
                  "min-w-0 text-xs",
                  status === "error" && !blankHere ? "text-destructive" : "text-muted-foreground",
                )}
              >
                {blankHere ? emptyStatus : STATUS_COPY[status]}
              </span>
            </div>
            <OnlyYou />
          </div>
          <textarea
            aria-label="Note"
            placeholder="Write a note"
            value={body}
            onChange={(event) => onChange(event.target.value)}
            onFocus={onFocus}
            onBlur={onBlur}
            maxLength={10000}
            rows={3}
            className="field-sizing-content min-h-12 w-full resize-none scroll-mb-28 bg-transparent text-base leading-normal break-words outline-none"
          />
        </li>
        <ListLink href="/notes" title="All notes" />
      </ListCard>
    </section>
  );
}
