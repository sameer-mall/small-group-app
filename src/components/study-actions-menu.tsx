"use client";

import { startTransition, useActionState, useState } from "react";
import { EllipsisIcon } from "lucide-react";
import { finishStudyAction, renameStudyAction } from "@/app/(app)/studies/actions";
import type { ActionState } from "@/app/(app)/group/actions";
import { BottomSheet } from "@/components/bottom-sheet";
import type { CurrentStudy } from "@/components/start-study";
import { orUnreachable } from "@/components/or-unreachable";
import { StudyNameField } from "@/components/study-name-field";
import { submitTo } from "@/components/submit-form";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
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
    const next = await orUnreachable(renameStudyAction)(study.id, prev, formData);
    if (next.success) onDone();
    return next;
  }, initialState);

  return (
    <form onSubmit={submitTo(formAction)} className="flex flex-col gap-5">
      <StudyNameField defaultValue={study.title} />
      {state.error && <p className="text-destructive text-sm">{state.error}</p>}
      <Button type="submit" disabled={pending}>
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
    const next = await orUnreachable(finishStudyAction)(study.id, prev, formData);
    if (next.success) onDone();
    return next;
  }, initialState);

  const moveUpcoming =
    study.lastDate !== null && study.lastDate >= today ? " You can move an upcoming meeting by editing it." : "";

  return (
    <ConfirmSheet
      title={`Finish ${study.title}?`}
      description={`It moves to past studies, where the whole group can still see its meetings.${moveUpcoming}`}
      action="Finish study"
      pending={pending}
      error={state.error}
      onConfirm={() => startTransition(() => finish(new FormData()))}
    />
  );
}

export function StudyActionsMenu({ study, serverToday }: { study: CurrentStudy; serverToday: string }) {
  const [open, setOpen] = useState<"rename" | "finish" | null>(null);
  const close = () => setOpen(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="quiet" size="icon" />} aria-label="Study actions">
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setOpen("rename")}>Rename</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setOpen("finish")}>Finish this study</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={open === "rename"} onOpenChange={(next) => !next && close()}>
        <BottomSheet title="Rename study">
          <RenameForm study={study} onDone={close} />
        </BottomSheet>
      </Dialog>

      <Dialog open={open === "finish"} onOpenChange={(next) => !next && close()}>
        <FinishConfirm study={study} serverToday={serverToday} onDone={close} />
      </Dialog>
    </>
  );
}
