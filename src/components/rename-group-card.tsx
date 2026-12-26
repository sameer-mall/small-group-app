"use client";

import { useActionState, useState } from "react";
import { renameGroupAction, type ActionState } from "@/app/(app)/group/actions";
import { submitTo } from "@/components/submit-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const initialState: ActionState = { error: null, success: false };

function RenameForm({ groupId, name, onDone }: { groupId: string; name: string; onDone: () => void }) {
  const [state, formAction, pending] = useActionState(async (prev: ActionState, formData: FormData) => {
    const next = await renameGroupAction(groupId, prev, formData);
    if (next.success) onDone();
    return next;
  }, initialState);

  return (
    <form onSubmit={submitTo(formAction)} className="flex flex-col gap-3">
      <input
        name="name"
        aria-label="Group name"
        defaultValue={name}
        placeholder="Wednesday night group"
        required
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

// Settings, admins only: the name of whichever group is open. The Group tab's
// Rename does the same thing.
export function RenameGroupCard({
  groupId,
  name,
  memberCount,
}: {
  groupId: string;
  name: string;
  memberCount: number;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-card rounded-card shadow-card flex items-center justify-between gap-3 p-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="text-muted-foreground tracking-label text-xs uppercase">This group</p>
        <p className="text-strong font-serif text-xl font-semibold break-words">{name}</p>
        <p className="text-tertiary text-xs">
          {`${memberCount} ${memberCount === 1 ? "member" : "members"} · you're an admin`}
        </p>
      </div>
      <Button
        type="button"
        variant="secondary"
        size="pill"
        aria-label="Rename group"
        onClick={() => setOpen(true)}
      >
        Rename
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-semibold">Rename group</DialogTitle>
            <DialogDescription>
              Everyone in the group sees this name. Your studies, recipes and invite link stay the same.
            </DialogDescription>
          </DialogHeader>
          <RenameForm groupId={groupId} name={name} onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
