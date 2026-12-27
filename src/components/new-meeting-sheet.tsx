"use client";

import { useActionState, useState } from "react";
import { Plus } from "lucide-react";
import { BottomSheet } from "@/components/bottom-sheet";
import { orUnreachable } from "@/components/or-unreachable";
import { StudySelect } from "@/components/study-select";
import type { StudyOption } from "@/components/study-select";
import { submitTo } from "@/components/submit-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { createMeetingAction } from "@/app/(app)/meetings/actions";
import type { ActionState } from "@/app/(app)/meetings/actions";

const initialState: ActionState = { error: null, success: false };

function NewMeetingForm({
  groupId,
  currentStudy,
  onDone,
}: {
  groupId: string;
  currentStudy: StudyOption | null;
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState(async (prev: ActionState, formData: FormData) => {
    const next = await orUnreachable(createMeetingAction)(groupId, prev, formData);
    if (next.success) onDone();
    return next;
  }, initialState);

  return (
    <form onSubmit={submitTo(formAction)} className="flex flex-col gap-5">
      <label className="flex flex-col gap-[7px]">
        <span className="text-sm font-semibold">Title</span>
        <input
          name="title"
          placeholder="Meeting title"
          required
          enterKeyHint="next"
          className="bg-card border-border focus:border-primary rounded-input h-[50px] w-full border-[1.5px] px-4 text-base outline-none"
        />
      </label>
      <label className="flex flex-col gap-[7px]">
        <span className="text-sm font-semibold">Date</span>
        <input
          name="date"
          type="date"
          required
          className="bg-card border-border focus:border-primary rounded-input h-[50px] w-full border-[1.5px] px-4 text-base outline-none"
        />
      </label>
      {currentStudy && (
        <StudySelect key={currentStudy.id} studies={[currentStudy]} defaultStudyId={currentStudy.id} />
      )}
      {state.error && <p className="text-destructive text-sm">{state.error}</p>}
      <Button type="submit" disabled={pending}>
        Create meeting
      </Button>
    </form>
  );
}

export function NewMeetingSheet({
  groupId,
  currentStudy,
  variant = "solid",
}: {
  groupId: string;
  currentStudy: StudyOption | null;
  variant?: "solid" | "quiet";
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button variant={variant} size="small" />}
        aria-label={currentStudy ? "Plan a meeting" : "Plan a meeting without a study"}
      >
        <Plus aria-hidden />
        Plan
      </DialogTrigger>
      <BottomSheet title="Plan a meeting" focusSheet>
        <NewMeetingForm groupId={groupId} currentStudy={currentStudy} onDone={() => setOpen(false)} />
      </BottomSheet>
    </Dialog>
  );
}
