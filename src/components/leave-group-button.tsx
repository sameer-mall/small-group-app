"use client";

import { startTransition, useActionState } from "react";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { leaveGroupAction } from "@/app/(app)/group/actions";
import type { ActionState } from "@/app/(app)/group/actions";

const initialState: ActionState = { error: null, success: false };

export function LeaveGroupButton({ groupId }: { groupId: string }) {
  const [state, action] = useActionState(
    leaveGroupAction.bind(null, groupId),
    initialState,
  );

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="danger" />}>Leave group</DialogTrigger>
      <ConfirmSheet
        title="Leave this group?"
        description="You'll need a new invite link to rejoin."
        action="Leave group"
        variant="danger"
        error={state.error}
        onConfirm={() => startTransition(() => action(new FormData()))}
      />
    </Dialog>
  );
}
