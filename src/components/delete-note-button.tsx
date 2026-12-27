"use client";

import { startTransition, useActionState, useState } from "react";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { orUnreachable } from "@/components/or-unreachable";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { deleteNoteAction } from "@/app/(app)/notes/actions";
import type { ActionState } from "@/app/(app)/notes/actions";

const initialState: ActionState = { error: null, success: false };

export function DeleteNoteButton({ noteId }: { noteId: string }) {
  const [open, setOpen] = useState(false);
  const [state, deleteAction, pending] = useActionState(
    orUnreachable(deleteNoteAction.bind(null, noteId)),
    initialState,
  );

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
          description="This is the only copy, and it can't be undone."
          action="Delete note"
          variant="danger"
          pending={pending}
          error={state.error}
          onConfirm={() => startTransition(() => deleteAction(new FormData()))}
        />
      </Dialog>
    </>
  );
}
