"use client";

import { useActionState } from "react";
import { orUnreachable } from "@/components/or-unreachable";
import { submitTo } from "@/components/submit-form";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/app/(app)/group/actions";
import { createGroupAction } from "./actions";

const initialState: ActionState = { error: null, success: false };

export function CreateGroupForm() {
  const [state, formAction, pending] = useActionState(orUnreachable(createGroupAction), initialState);

  return (
    <form onSubmit={submitTo(formAction)} className="flex flex-col gap-3.5">
      <TextField id="name" label="Group name" name="name" required placeholder="Thursday night group" />
      <Button type="submit" disabled={pending}>
        Create group
      </Button>
      {state.error && <p className="text-destructive text-center text-sm">{state.error}</p>}
    </form>
  );
}
