"use client";

import { startTransition, useActionState, useState } from "react";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { deleteNoteAction } from "@/app/(app)/notes/actions";
import type { ActionState } from "@/app/(app)/notes/actions";

const initialState: ActionState = { error: null, success: false };

export function DeleteNoteButton({ noteId }: { noteId: string }) {
  const [open, setOpen] = useState(false);
  const [state, deleteAction] = useActionState(deleteNoteAction.bind(null, noteId), initialState);

  return (
    <>
      <Button
        type="button"
        variant="danger"
        onClick={() => setOpen(true)}
      >
        Delete note
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <ConfirmSheet
          title="Delete this note?"
          description="Its meeting is already gone, so this is the only copy. It can't be undone."
          action="Delete note"
          variant="danger"
          error={state.error}
          onConfirm={() => startTransition(() => deleteAction(new FormData()))}
        />
      </Dialog>
    </>
  );
}
