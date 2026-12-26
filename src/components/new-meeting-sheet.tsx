"use client";

import { useActionState, useState } from "react";
import { BottomSheet } from "@/components/bottom-sheet";
import { StudySelect, type StudyOption } from "@/components/study-select";
import { submitTo } from "@/components/submit-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createMeetingAction, type ActionState } from "@/app/(app)/meetings/actions";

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
    const next = await createMeetingAction(groupId, prev, formData);
    if (next.success) onDone();
    return next;
  }, initialState);

  return (
    <form onSubmit={submitTo(formAction)} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5">
        <span className="text-strong text-sm font-medium">Title</span>
        <input
          name="title"
          placeholder="Meeting title"
          required
          enterKeyHint="next"
          className="bg-card border-border focus:border-primary rounded-input min-h-tap w-full border-[1.5px] px-4 py-3.5 text-[16px] outline-none"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-strong text-sm font-medium">Date</span>
        <input
          name="date"
          type="date"
          required
          className="bg-card border-border focus:border-primary rounded-input min-h-tap w-full border-[1.5px] px-4 py-3.5 text-[16px] outline-none"
        />
      </label>
      {/* Between studies there is nothing to choose. The key starts the field
          over if the current study changes while the sheet is open. */}
      {currentStudy && (
        <StudySelect key={currentStudy.id} studies={[currentStudy]} defaultStudyId={currentStudy.id} />
      )}
      {state.error && <p className="text-destructive text-xs">{state.error}</p>}
      <Button type="submit" size="block" disabled={pending}>
        Create meeting
      </Button>
    </form>
  );
}

// Between studies the button says what it will do, and steps back when
// "Start a new study" sits above it.
export function NewMeetingSheet({
  groupId,
  currentStudy,
  variant = "primary",
}: {
  groupId: string;
  currentStudy: StudyOption | null;
  variant?: "primary" | "outline";
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant={variant} size="block" />}>
        {currentStudy ? "Plan a meeting" : "Plan a meeting without a study"}
      </DialogTrigger>
      <BottomSheet>
        <DialogHeader>
          <DialogTitle className="font-serif text-xl font-semibold">Plan a meeting</DialogTitle>
        </DialogHeader>
        <NewMeetingForm groupId={groupId} currentStudy={currentStudy} onDone={() => setOpen(false)} />
      </BottomSheet>
    </Dialog>
  );
}
