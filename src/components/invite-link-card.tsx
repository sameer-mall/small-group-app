"use client";

import { startTransition, useActionState, useState } from "react";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { useCopyText } from "@/components/use-copy-text";
import { rotateInviteAction } from "@/app/(app)/group/actions";
import type { ActionState } from "@/app/(app)/group/actions";

const initialState: ActionState = { error: null, success: false };

export function InviteLinkCard({
  url,
  groupId,
  isAdmin,
}: {
  url: string;
  groupId: string;
  isAdmin: boolean;
}) {
  const { copied, copy } = useCopyText(url);
  const [rotateOpen, setRotateOpen] = useState(false);
  const [state, rotateAction] = useActionState(
    rotateInviteAction.bind(null, groupId),
    initialState,
  );

  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    if (state.success) setRotateOpen(false);
  }

  return (
    <div className="bg-card rounded-card shadow-card flex flex-col gap-2.5 p-4">
      <p className="text-muted-foreground text-sm font-semibold">Invite link</p>
      <div className="flex items-center gap-2">
        <p
          data-testid="invite-url"
          className="bg-surface-tint text-strong flex-1 overflow-hidden rounded-[10px] px-3 py-2.5 font-mono text-xs text-ellipsis whitespace-nowrap"
        >
          {url}
        </p>
        <Button type="button" size="small" onClick={copy}>
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-muted-foreground text-xs">Anyone with this link can request to join.</p>
        {isAdmin && (
          <Dialog open={rotateOpen} onOpenChange={setRotateOpen}>
            <DialogTrigger render={<Button variant="quiet" size="small" />}>
              Rotate link
            </DialogTrigger>
            <ConfirmSheet
              title="Rotate invite link"
              description="New link invalidates the old one for new joiners. Members and pending requests keep their access."
              action="Rotate link"
              error={state.error}
              onConfirm={() => startTransition(() => rotateAction(new FormData()))}
            />
          </Dialog>
        )}
      </div>
    </div>
  );
}
