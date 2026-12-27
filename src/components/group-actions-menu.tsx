"use client";

import { startTransition, useActionState, useState } from "react";
import { EllipsisIcon } from "lucide-react";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { orUnreachable } from "@/components/or-unreachable";
import { RenameGroupSheet } from "@/components/rename-group-sheet";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { leaveGroupAction, rotateInviteAction } from "@/app/(app)/group/actions";
import type { ActionState } from "@/app/(app)/group/actions";

const initialState: ActionState = { error: null, success: false };

function ChangeInviteLink({ groupId, onDone }: { groupId: string; onDone: () => void }) {
  const [state, change, pending] = useActionState(async (prev: ActionState, formData: FormData) => {
    const next = await orUnreachable(rotateInviteAction)(groupId, prev, formData);
    if (next.success) onDone();
    return next;
  }, initialState);

  return (
    <ConfirmSheet
      title="Change invite link?"
      description="The old link stops working. Members and anyone already waiting to join aren't affected."
      action="Change link"
      pending={pending}
      error={state.error}
      onConfirm={() => startTransition(() => change(new FormData()))}
    />
  );
}

function LeaveGroup({ groupId }: { groupId: string }) {
  const [state, leave, pending] = useActionState(
    orUnreachable(leaveGroupAction.bind(null, groupId)),
    initialState,
  );

  return (
    <ConfirmSheet
      title="Leave this group?"
      description="To come back, you'd ask to join again with the invite link."
      action="Leave group"
      variant="danger"
      pending={pending}
      error={state.error}
      onConfirm={() => startTransition(() => leave(new FormData()))}
    />
  );
}

export function GroupActionsMenu({ groupId, name, isAdmin }: { groupId: string; name: string; isAdmin: boolean }) {
  const [open, setOpen] = useState<"rename" | "link" | "leave" | null>(null);
  const close = () => setOpen(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="quiet" size="icon" />} aria-label="Group actions">
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {isAdmin && (
            <>
              <DropdownMenuItem onClick={() => setOpen("rename")}>Rename</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setOpen("link")}>Change invite link</DropdownMenuItem>
            </>
          )}
          <DropdownMenuItem variant="danger" onClick={() => setOpen("leave")}>
            Leave group
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <RenameGroupSheet groupId={groupId} name={name} open={open === "rename"} onDone={close} />
      <Dialog open={open === "link"} onOpenChange={(next) => !next && close()}>
        <ChangeInviteLink groupId={groupId} onDone={close} />
      </Dialog>
      <Dialog open={open === "leave"} onOpenChange={(next) => !next && close()}>
        <LeaveGroup groupId={groupId} />
      </Dialog>
    </>
  );
}
