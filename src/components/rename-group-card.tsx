"use client";

import { useActionState, useState } from "react";
import { renameGroupAction } from "@/app/(app)/group/actions";
import type { ActionState } from "@/app/(app)/group/actions";
import { submitTo } from "@/components/submit-form";
import { BottomSheet } from "@/components/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

const initialState: ActionState = { error: null, success: false };

function RenameForm({ groupId, name, onDone }: { groupId: string; name: string; onDone: () => void }) {
  const [state, formAction, pending] = useActionState(async (prev: ActionState, formData: FormData) => {
    const next = await renameGroupAction(groupId, prev, formData);
    if (next.success) onDone();
    return next;
  }, initialState);

  return (
    <form onSubmit={submitTo(formAction)} className="flex flex-col gap-4">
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
      <Button type="submit" disabled={pending}>
        Save
      </Button>
    </form>
  );
}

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
        <p className="text-muted-foreground text-sm font-semibold">This group</p>
        <p className="text-strong font-serif text-xl font-semibold break-words">{name}</p>
        <p className="text-muted-foreground text-xs">
          {`${memberCount} ${memberCount === 1 ? "member" : "members"} · you're an admin`}
        </p>
      </div>
      <Button
        type="button"
        variant="quiet"
        size="small"
        aria-label="Rename group"
        onClick={() => setOpen(true)}
      >
        Rename
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <BottomSheet
          title="Rename group"
          description="Everyone in the group sees this name. Your studies, recipes and invite link stay the same."
        >
          <RenameForm groupId={groupId} name={name} onDone={() => setOpen(false)} />
        </BottomSheet>
      </Dialog>
    </div>
  );
}
