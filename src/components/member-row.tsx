"use client";

import { startTransition, useActionState, useState } from "react";
import { Avatar } from "@/components/avatar";
import { BottomSheet, SheetActions } from "@/components/bottom-sheet";
import { ListButton, ListRow } from "@/components/list-card";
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

function MemberActions({ groupId, member, onDone }: { groupId: string; member: Member; onDone: () => void }) {
  const change = (action: typeof promoteMemberAction) => async (prev: ActionState, formData: FormData) => {
    const next = await action({ groupId, memberUserId: member.userId }, prev, formData);
    if (next.success) onDone();
    return next;
  };
  const isAdmin = member.role === "admin";
  const [roleState, changeRole, changingRole] = useActionState(
    change(isAdmin ? demoteMemberAction : promoteMemberAction),
    initialState,
  );
  const [removeState, remove, removing] = useActionState(change(removeMemberAction), initialState);

  const error = roleState.error ?? removeState.error;
  const pending = changingRole || removing;

  return (
    <>
      {error && <p className="text-destructive text-sm">{error}</p>}
      <SheetActions>
        <Button
          type="button"
          variant="quiet"
          disabled={pending}
          onClick={() => startTransition(() => changeRole(new FormData()))}
        >
          {isAdmin ? "Remove admin" : "Make admin"}
        </Button>
        <Button
          type="button"
          variant="danger"
          disabled={pending}
          onClick={() => startTransition(() => remove(new FormData()))}
        >
          Remove from group
        </Button>
      </SheetActions>
    </>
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
  const [open, setOpen] = useState(false);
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
        onClick={() => setOpen(true)}
      />
      <Dialog open={open} onOpenChange={setOpen}>
        <BottomSheet title={member.name} focusSheet>
          <MemberActions groupId={groupId} member={member} onDone={() => setOpen(false)} />
        </BottomSheet>
      </Dialog>
    </>
  );
}
