"use client";

import { useActionState, useState } from "react";
import { submitTo } from "@/components/submit-form";
import { Button } from "@/components/ui/button";
import { useRefetchGroupsAfter } from "@/components/use-refetch-groups";
import { renameGroupAction } from "@/app/(app)/group/actions";
import type { ActionState } from "@/app/(app)/group/actions";
import { PageHeader } from "@/components/page";

const initialState: ActionState = { error: null, success: false };

export function GroupNameHeader({
  groupId,
  name,
  isAdmin,
}: {
  groupId: string;
  name: string;
  isAdmin: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [state, formAction] = useActionState(
    renameGroupAction.bind(null, groupId),
    initialState,
  );

  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    if (state.success) setEditing(false);
  }

  useRefetchGroupsAfter(state);

  if (!isAdmin) {
    return <PageHeader title={name} />;
  }

  if (!editing) {
    return (
      <PageHeader
        title={name}
        action={
          <Button type="button" variant="quiet" size="small" onClick={() => setEditing(true)}>
            Rename
          </Button>
        }
      />
    );
  }

  return (
    <form onSubmit={submitTo(formAction)} className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <input
          name="name"
          defaultValue={name}
          required
          autoFocus
          className="bg-card border-border focus:border-primary rounded-input min-h-tap min-w-0 flex-1 border-[1.5px] px-3 py-2 text-lg font-semibold outline-none"
        />
        <Button type="submit" size="small">Save</Button>
        <Button type="button" variant="quiet" size="small" onClick={() => setEditing(false)}>
          Cancel
        </Button>
      </div>
      {state.error && <p className="text-destructive text-xs">{state.error}</p>}
    </form>
  );
}
