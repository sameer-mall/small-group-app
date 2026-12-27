"use client";

import { useActionState, useState } from "react";
import { Plus } from "lucide-react";
import { orUnreachable } from "@/components/or-unreachable";
import { Button } from "@/components/ui/button";
import { addAdhocItemAction } from "@/app/(app)/meals/actions";
import type { ActionState } from "@/app/(app)/meals/actions";

const initialState: ActionState = { error: null, success: false };

export function AddAdhocItem({ meetingId }: { meetingId: string }) {
  const [label, setLabel] = useState("");
  const [state, formAction, pending] = useActionState(
    orUnreachable(addAdhocItemAction.bind(null, meetingId)),
    initialState,
  );

  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (state.success) setLabel("");
  }

  return (
    <li>
      <form action={formAction}>
        <div className="group flex min-h-16 items-center gap-3">
          <span
            aria-hidden
            className="text-muted-foreground group-focus-within:text-accent-strong flex size-9 shrink-0 items-center justify-center"
          >
            <Plus className="size-5" />
          </span>
          <input
            name="label"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="Add an item"
            aria-label="Add an item"
            enterKeyHint="done"
            className="h-tap min-w-0 flex-1 bg-transparent text-base outline-none"
          />
          <Button type="submit" variant="quiet" size="small" disabled={pending} aria-label="Add item">
            Add
          </Button>
        </div>
        {state.error && <p className="text-destructive pb-3 pl-12 text-sm">{state.error}</p>}
      </form>
    </li>
  );
}
