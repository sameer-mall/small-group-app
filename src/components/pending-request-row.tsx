"use client";

import { startTransition, useActionState } from "react";
import { Avatar } from "@/components/avatar";
import { ListRow } from "@/components/list-card";
import { Button } from "@/components/ui/button";
import { approveRequestAction, denyRequestAction } from "@/app/(app)/group/actions";
import type { ActionState } from "@/app/(app)/group/actions";

const initialState: ActionState = { error: null, success: false };

interface PendingRequest {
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
    <ListRow
      title={`${request.name} wants to join`}
      detail={request.email}
      leading={<Avatar name={request.name} image={request.image} className="size-10" />}
    >
      <div className="flex flex-col gap-2.5 pb-4">
        <div className="flex gap-2.5">
          <Button
            type="button"
            variant="quiet"
            className="flex-1"
            onClick={() => startTransition(() => denyAction(new FormData()))}
          >
            Deny
          </Button>
          <Button
            type="button"
            className="flex-1"
            onClick={() => startTransition(() => approveAction(new FormData()))}
          >
            Approve
          </Button>
        </div>
        {error && <p className="text-destructive text-sm">{error}</p>}
      </div>
    </ListRow>
  );
}
