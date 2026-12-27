"use client";

import { startTransition, useActionState, useState } from "react";
import { Avatar } from "@/components/avatar";
import { BottomSheet, SheetActions } from "@/components/bottom-sheet";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { ListButton, ListRow } from "@/components/list-card";
import { orUnreachable } from "@/components/or-unreachable";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  demoteMemberAction,
  promoteMemberAction,
  removeMemberAction,
} from "@/app/(app)/group/actions";
import type { ActionState } from "@/app/(app)/group/actions";

const initialState: ActionState = { error: null, success: false };

interface Member {
  userId: string;
  name: string;
  image: string | null;
  role: string;
}

interface MemberChange {
  groupId: string;
  member: Member;
  onDone: () => void;
}

function useMemberChange(action: typeof promoteMemberAction, { groupId, member, onDone }: MemberChange) {
  const [state, change, pending] = useActionState(async (prev: ActionState, formData: FormData) => {
    const next = await orUnreachable(action)({ groupId, memberUserId: member.userId }, prev, formData);
    if (next.success) onDone();
    return next;
  }, initialState);
  return { error: state.error, pending, change: () => startTransition(() => change(new FormData())) };
}

function MemberActions({ onRemove, ...target }: MemberChange & { onRemove: () => void }) {
  const isAdmin = target.member.role === "admin";
  const role = useMemberChange(isAdmin ? demoteMemberAction : promoteMemberAction, target);

  return (
    <BottomSheet title={target.member.name} focusSheet>
      {role.error && <p className="text-destructive text-sm">{role.error}</p>}
      <SheetActions>
        <Button type="button" variant="quiet" disabled={role.pending} onClick={role.change}>
          {isAdmin ? "Remove admin" : "Make admin"}
        </Button>
        <Button type="button" variant="danger" disabled={role.pending} onClick={onRemove}>
          Remove from group
        </Button>
      </SheetActions>
    </BottomSheet>
  );
}

function RemoveMember(target: MemberChange) {
  const removal = useMemberChange(removeMemberAction, target);

  return (
    <ConfirmSheet
      title={`Remove ${target.member.name}?`}
      description="To come back, they'd ask to join again with the invite link."
      action="Remove from group"
      variant="danger"
      pending={removal.pending}
      error={removal.error}
      onConfirm={removal.change}
    />
  );
}

export function MemberRow({
  member,
  groupId,
  isSelf,
  canManage,
}: {
  member: Member;
  groupId: string;
  isSelf: boolean;
  canManage: boolean;
}) {
  const [open, setOpen] = useState<"actions" | "remove" | null>(null);
  const close = () => setOpen(null);
  const avatar = (
    <span aria-hidden className="shrink-0">
      <Avatar name={member.name} image={member.image} className="size-9" />
    </span>
  );
  const role = member.role === "admin" && <span className="text-muted-foreground shrink-0 text-sm">Admin</span>;

  if (!canManage) {
    return <ListRow title={isSelf ? `${member.name} (you)` : member.name} leading={avatar} trailing={role} />;
  }

  return (
    <>
      <ListButton
        title={member.name}
        leading={
          <>
            <span className="sr-only">Manage</span>
            {avatar}
          </>
        }
        trailing={role}
        onClick={() => setOpen("actions")}
      />
      <Dialog open={open === "actions"} onOpenChange={(next) => !next && close()}>
        <MemberActions groupId={groupId} member={member} onDone={close} onRemove={() => setOpen("remove")} />
      </Dialog>
      <Dialog open={open === "remove"} onOpenChange={(next) => !next && close()}>
        <RemoveMember groupId={groupId} member={member} onDone={close} />
      </Dialog>
    </>
  );
}
