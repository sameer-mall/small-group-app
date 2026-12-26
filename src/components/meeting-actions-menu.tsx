"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { EllipsisIcon } from "lucide-react";
import { orUnreachable } from "@/components/or-unreachable";
import { StudySelect } from "@/components/study-select";
import type { StudyOption } from "@/components/study-select";
import { submitTo } from "@/components/submit-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  deleteMeetingAction,
  updateMeetingAction,
} from "@/app/(app)/meetings/actions";
import type { ActionState } from "@/app/(app)/meetings/actions";
import type { Meeting } from "@/lib/meetings";

const initialState: ActionState = { error: null, success: false };

function EditMeetingForm({
  meeting,
  studies,
  onDone,
}: {
  meeting: Meeting;
  studies: StudyOption[];
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState(async (prev: ActionState, formData: FormData) => {
    const next = await orUnreachable(updateMeetingAction)(meeting.id, prev, formData);
    if (next.success) onDone();
    return next;
  }, initialState);

  return (
    <form onSubmit={submitTo(formAction)} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5">
        <span className="text-strong text-sm font-medium">Title</span>
        <input
          name="title"
          defaultValue={meeting.title}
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
          defaultValue={meeting.date}
          required
          className="bg-card border-border focus:border-primary rounded-input min-h-tap w-full border-[1.5px] px-4 py-3.5 text-[16px] outline-none"
        />
      </label>
      <StudySelect studies={studies} defaultStudyId={meeting.studyId} />
      {state.error && <p className="text-destructive text-xs">{state.error}</p>}
      <Button type="submit" size="block" disabled={pending}>
        Save changes
      </Button>
    </form>
  );
}

export function MeetingActionsMenu({
  meeting,
  studies,
}: {
  meeting: Meeting;
  studies: StudyOption[];
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const editDialog = useRef<HTMLDivElement>(null);

  const [deleteState, deleteAction] = useActionState(
    orUnreachable(deleteMeetingAction.bind(null, meeting.id)),
    initialState,
  );

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="neutral" size="icon" />}
          aria-label="Meeting actions"
        >
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setEditOpen(true)}>Edit</DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
            Delete meeting
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent ref={editDialog} initialFocus={editDialog}>
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-semibold">Edit meeting</DialogTitle>
          </DialogHeader>
          <EditMeetingForm meeting={meeting} studies={studies} onDone={() => setEditOpen(false)} />
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this meeting?</DialogTitle>
            <DialogDescription>
              {"Its meal plan, claims, and prayer wall are deleted with it. Everyone's notes are kept in My notes."}
            </DialogDescription>
          </DialogHeader>
          {deleteState.error && <p className="text-destructive text-xs">{deleteState.error}</p>}
          <DialogFooter className="flex-col sm:flex-row">
            <DialogClose render={<Button variant="outline" type="button" autoFocus />}>
              Cancel
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              onClick={() => startTransition(() => deleteAction(new FormData()))}
            >
              Delete meeting
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
