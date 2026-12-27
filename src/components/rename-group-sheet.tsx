"use client";

import { useActionState } from "react";
import { renameGroupAction } from "@/app/(app)/group/actions";
import type { ActionState } from "@/app/(app)/group/actions";
import { submitTo } from "@/components/submit-form";
import { BottomSheet } from "@/components/bottom-sheet";
import { orUnreachable } from "@/components/or-unreachable";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

const initialState: ActionState = { error: null, success: false };

interface RenameGroupProps {
  groupId: string;
  name: string;
  onDone: () => void;
}

function RenameForm({ groupId, name, onDone }: RenameGroupProps) {
  const [state, formAction, pending] = useActionState(async (prev: ActionState, formData: FormData) => {
    const next = await orUnreachable(renameGroupAction)(groupId, prev, formData);
    if (next.success) onDone();
    return next;
  }, initialState);

  return (
    <form onSubmit={submitTo(formAction)} className="flex flex-col gap-5">
      <input
        name="name"
        aria-label="Group name"
        defaultValue={name}
        placeholder="Wednesday night group"
        required
        enterKeyHint="done"
        className="bg-card border-border focus:border-primary rounded-input min-h-tap w-full border-[1.5px] px-4 py-3.5 text-base outline-none"
      />
      {state.error && <p className="text-destructive text-sm">{state.error}</p>}
      <Button type="submit" disabled={pending}>
        Save
      </Button>
    </form>
  );
}

export function RenameGroupSheet({ open, ...props }: RenameGroupProps & { open: boolean }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && props.onDone()}>
      <BottomSheet title="Rename group">
        <RenameForm {...props} />
      </BottomSheet>
    </Dialog>
  );
}
