"use client";

import { startTransition, useActionState } from "react";
import { orUnreachable } from "@/components/or-unreachable";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/app/(app)/group/actions";
import { requestToJoinAction } from "./actions";

const initialState: ActionState = { error: null, success: false };

export function AskToJoin({ code }: { code: string }) {
  const [state, ask, pending] = useActionState(
    orUnreachable(requestToJoinAction.bind(null, code)),
    initialState,
  );

  return (
    <div className="flex flex-col gap-3.5">
      <Button type="button" disabled={pending} onClick={() => startTransition(() => ask(new FormData()))}>
        Ask to join
      </Button>
      {state.error && <p className="text-destructive text-center text-sm">{state.error}</p>}
    </div>
  );
}
