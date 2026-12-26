"use client";

import { useActionState, useState } from "react";
import { startStudyAction } from "@/app/(app)/studies/actions";
import type { ActionState } from "@/app/(app)/group/actions";
import { BottomSheet } from "@/components/bottom-sheet";
import { submitTo } from "@/components/submit-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToday } from "@/components/use-today";

// The study that starting a new one would finish.
export type CurrentStudy = { id: string; title: string; lastDate: string | null };

const initialState: ActionState = { error: null, success: false };

function StartStudyForm({
  groupId,
  current,
  serverToday,
  onDone,
}: {
  groupId: string;
  current: CurrentStudy | null;
  serverToday: string;
  onDone: () => void;
}) {
  const today = useToday(serverToday);
  const [state, formAction, pending] = useActionState(async (prev: ActionState, formData: FormData) => {
    const next = await startStudyAction(groupId, current?.id ?? null, prev, formData);
    if (next.success) onDone();
    return next;
  }, initialState);

  return (
    <form onSubmit={submitTo(formAction)} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-strong text-sm font-medium">Study name</span>
        <input
          name="title"
          placeholder="The Bible Project"
          required
          maxLength={120}
          enterKeyHint="done"
          className="bg-card border-border focus:border-primary rounded-input min-h-tap w-full border-[1.5px] px-4 py-3.5 text-[16px] outline-none"
        />
      </label>
      <div className="bg-surface-tint text-strong rounded-chip flex flex-col gap-2 p-4 text-sm leading-normal break-words">
        {current && (
          <p>
            This finishes {current.title} and moves it to past studies.
            {current.lastDate !== null &&
              current.lastDate >= today &&
              " Its upcoming meetings stay with it, and you can edit one to move it."}
          </p>
        )}
        <p>Your members, recipes and invite link stay as they are. Nobody has to join again.</p>
      </div>
      {state.error && <p className="text-destructive text-xs">{state.error}</p>}
      <div className="flex flex-col gap-2.5">
        <Button type="submit" size="block" disabled={pending}>
          Start study
        </Button>
        <DialogClose render={<Button type="button" variant="outline" size="block" />}>Cancel</DialogClose>
      </div>
    </form>
  );
}

// The form lives inside the sheet, so it starts fresh each time it opens.
export function StartStudySheet({
  open,
  onOpenChange,
  ...form
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupId: string;
  current: CurrentStudy | null;
  serverToday: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <BottomSheet>
        <DialogHeader>
          <DialogTitle className="font-serif text-xl font-semibold">Start a new study</DialogTitle>
          <DialogDescription className="sr-only">Name the study your group is starting.</DialogDescription>
        </DialogHeader>
        <StartStudyForm {...form} onDone={() => onOpenChange(false)} />
      </BottomSheet>
    </Dialog>
  );
}

export function StartStudyButton({
  variant,
  ...sheet
}: {
  variant: "primary" | "secondary";
  groupId: string;
  current: CurrentStudy | null;
  serverToday: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant={variant} size="block" onClick={() => setOpen(true)}>
        Start a new study
      </Button>
      <StartStudySheet open={open} onOpenChange={setOpen} {...sheet} />
    </>
  );
}
