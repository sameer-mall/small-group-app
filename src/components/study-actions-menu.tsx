"use client";

import { startTransition, useActionState, useState } from "react";
import { EllipsisIcon } from "lucide-react";
import { finishStudyAction, renameStudyAction } from "@/app/(app)/studies/actions";
import type { ActionState } from "@/app/(app)/group/actions";
import { BottomSheet } from "@/components/bottom-sheet";
import type { CurrentStudy } from "@/components/start-study";
import { submitTo } from "@/components/submit-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToday } from "@/components/use-today";

const initialState: ActionState = { error: null, success: false };

function RenameForm({ study, onDone }: { study: CurrentStudy; onDone: () => void }) {
  const [state, formAction, pending] = useActionState(async (prev: ActionState, formData: FormData) => {
    const next = await renameStudyAction(study.id, prev, formData);
    if (next.success) onDone();
    return next;
  }, initialState);

  return (
    <form onSubmit={submitTo(formAction)} className="flex flex-col gap-3">
      <input
        name="title"
        aria-label="Study name"
        defaultValue={study.title}
        required
        maxLength={120}
        enterKeyHint="done"
        className="bg-card border-border focus:border-primary rounded-input min-h-tap w-full border-[1.5px] px-4 py-3.5 text-[16px] outline-none"
      />
      {state.error && <p className="text-destructive text-xs">{state.error}</p>}
      <Button type="submit" size="block" disabled={pending}>
        Save
      </Button>
    </form>
  );
}

function FinishConfirm({
  study,
  serverToday,
  onDone,
}: {
  study: CurrentStudy;
  serverToday: string;
  onDone: () => void;
}) {
  const today = useToday(serverToday);
  const [state, finish, pending] = useActionState(async (prev: ActionState, formData: FormData) => {
    const next = await finishStudyAction(study.id, prev, formData);
    if (next.success) onDone();
    return next;
  }, initialState);

  return (
    <>
      <DialogDescription className="bg-surface-tint text-strong rounded-chip p-4 leading-normal">
        It moves to past studies for the whole group. You can still look back at its meetings.
        {study.lastDate !== null &&
          study.lastDate >= today &&
          " Its upcoming meetings stay with it, and you can edit one to move it."}
      </DialogDescription>
      {state.error && <p className="text-destructive text-xs">{state.error}</p>}
      <div className="flex flex-col gap-2.5">
        <Button
          type="button"
          size="block"
          disabled={pending}
          onClick={() => startTransition(() => finish(new FormData()))}
        >
          Finish study
        </Button>
        <DialogClose render={<Button type="button" variant="outline" size="block" />}>Cancel</DialogClose>
      </div>
    </>
  );
}

// Renaming and finishing the current study, for admins, on All studies only.
// Finishing is rare and affects everyone, so it sits behind this menu and a
// confirmation rather than in plain sight every week.
export function StudyActionsMenu({ study, serverToday }: { study: CurrentStudy; serverToday: string }) {
  // Siblings of the menu, not children: see meeting-actions-menu.tsx.
  const [open, setOpen] = useState<"rename" | "finish" | null>(null);
  const close = () => setOpen(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="neutral" size="icon" />}
          aria-label="Study actions"
        >
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto min-w-44">
          <DropdownMenuItem onClick={() => setOpen("rename")}>Rename</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setOpen("finish")}>Finish this study</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={open === "rename"} onOpenChange={(next) => !next && close()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-semibold">Rename study</DialogTitle>
          </DialogHeader>
          <RenameForm study={study} onDone={close} />
        </DialogContent>
      </Dialog>

      <Dialog open={open === "finish"} onOpenChange={(next) => !next && close()}>
        <BottomSheet>
          <DialogHeader>
            <DialogTitle className="font-serif text-xl leading-tight font-semibold break-words">
              Finish {study.title}?
            </DialogTitle>
          </DialogHeader>
          <FinishConfirm study={study} serverToday={serverToday} onDone={close} />
        </BottomSheet>
      </Dialog>
    </>
  );
}
