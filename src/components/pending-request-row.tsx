"use client";

import { startTransition, useActionState } from "react";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import { approveRequestAction, denyRequestAction } from "@/app/(app)/group/actions";
import type { ActionState } from "@/app/(app)/group/actions";

const initialState: ActionState = { error: null, success: false };

export interface PendingRequest {
  id: string;
  name: string;
  email: string;
  image: string | null;
}

export function PendingRequestRow({ request }: { request: PendingRequest }) {
  const [approveState, approveAction] = useActionState(
    approveRequestAction.bind(null, request.id),
    initialState,
  );
  const [denyState, denyAction] = useActionState(
    denyRequestAction.bind(null, request.id),
    initialState,
  );

  const error = approveState.error ?? denyState.error;

  return (
    <div
      className="bg-warning-surface border-warning-border rounded-chip flex flex-col gap-2 border p-4"
      data-testid="pending-request-row"
    >
      <div className="flex items-center gap-2.5">
        <Avatar name={request.name} image={request.image} />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold break-words">{request.name} wants to join</p>
          <p className="text-muted-foreground text-xs break-words">{request.email}</p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 pl-[42px]">
        <Button
          type="button"
          variant="success"
          size="pill"
          onClick={() => startTransition(() => approveAction(new FormData()))}
        >
          Approve
        </Button>
        <Button
          type="button"
          variant="outline"
          size="pill"
          onClick={() => startTransition(() => denyAction(new FormData()))}
        >
          Deny
        </Button>
      </div>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}
