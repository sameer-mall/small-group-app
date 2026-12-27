"use client";

import { useActionState, useState } from "react";
import type { ReactNode } from "react";
import { startStudyAction } from "@/app/(app)/studies/actions";
import type { ActionState } from "@/app/(app)/group/actions";
import { BottomSheet } from "@/components/bottom-sheet";
import { orUnreachable } from "@/components/or-unreachable";
import { StudyNameField } from "@/components/study-name-field";
import { submitTo } from "@/components/submit-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription } from "@/components/ui/dialog";
import { useToday } from "@/components/use-today";

export interface CurrentStudy {
  id: string;
  title: string;
  lastDate: string | null;
}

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
    const next = await orUnreachable(startStudyAction)({ groupId, finishing: current?.id ?? null }, prev, formData);
    if (next.success) onDone();
    return next;
  }, initialState);

  return (
    <form onSubmit={submitTo(formAction)} className="flex flex-col gap-5">
      <StudyNameField />
      {current && (
        <DialogDescription className="-mt-1.5">
          {current.title} and its meetings move to past studies.
          {current.lastDate !== null &&
            current.lastDate >= today &&
            " You can move an upcoming meeting by editing it."}
        </DialogDescription>
      )}
      {state.error && <p className="text-destructive text-sm">{state.error}</p>}
      <Button type="submit" disabled={pending}>
        Start study
      </Button>
    </form>
  );
}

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
      <BottomSheet title="New study" focusSheet>
        <StartStudyForm {...form} onDone={() => onOpenChange(false)} />
      </BottomSheet>
    </Dialog>
  );
}

export function StartStudyButton({
  variant,
  size = "full",
  label,
  children,
  ...sheet
}: {
  variant: "solid" | "quiet";
  size?: "full" | "small";
  label?: string;
  children: ReactNode;
  groupId: string;
  current: CurrentStudy | null;
  serverToday: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant={variant} size={size} aria-label={label} onClick={() => setOpen(true)}>
        {children}
      </Button>
      <StartStudySheet open={open} onOpenChange={setOpen} {...sheet} />
    </>
  );
}
