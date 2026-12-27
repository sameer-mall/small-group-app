"use client";

import { startTransition, useActionState, useState } from "react";
import type { WallPerson } from "@/lib/prayers";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { orUnreachable } from "@/components/or-unreachable";
import { notJoinedCallout, waitingCaption } from "@/components/assign-prayers-copy";
import { assignPrayersAction } from "@/app/(app)/prayers/actions";
import type { ActionState } from "@/app/(app)/prayers/actions";

const initialState: ActionState = { error: null, success: false };

export function AssignPrayersButton({
  meetingId,
  requestCount,
  writing,
  notJoined,
  currentUserId,
}: {
  meetingId: string;
  requestCount: number;
  writing: WallPerson[];
  notJoined: WallPerson[];
  currentUserId: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, assign, pending] = useActionState(
    orUnreachable(assignPrayersAction.bind(null, meetingId)),
    initialState,
  );

  if (requestCount < 2) {
    return <p className="text-muted-foreground text-center text-[12.5px]">Prayers can be assigned once two requests are in.</p>;
  }
  if (writing.length > 0) {
    return (
      <p className="text-muted-foreground text-center text-[12.5px]">
        {waitingCaption(writing, currentUserId)}
      </p>
    );
  }

  const callout = notJoinedCallout(notJoined, currentUserId);

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={<Button />}>Assign prayers</DialogTrigger>
        <ConfirmSheet
          title="Assign prayers?"
          description={`${requestCount} requests are on the wall. Everyone who posted gets one to pray for this week, never their own.`}
          action={pending ? "Assigning…" : "Assign prayers"}
          pending={pending}
          error={state.error}
          onConfirm={() => startTransition(() => assign(new FormData()))}
        >
          {callout && (
            <p className="bg-surface-tint text-strong rounded-chip px-4 py-3 text-sm leading-normal">{callout}</p>
          )}
          <p className="text-muted-foreground text-sm">
            The wall locks once prayers are assigned. Nothing can be edited afterwards.
          </p>
        </ConfirmSheet>
      </Dialog>
      <p className="text-muted-foreground -mt-1.5 text-center text-[12.5px]">
        {`${requestCount} people posted · you'll each get one to pray for`}
      </p>
    </>
  );
}
