"use client";

import { startTransition, useActionState } from "react";
import { useRouter } from "next/navigation";
import { joinPrayerWallAction } from "@/app/(app)/prayers/actions";
import type { ActionState } from "@/app/(app)/prayers/actions";
import { orUnreachable } from "@/components/or-unreachable";
import { Button } from "@/components/ui/button";

const initialState: ActionState = { error: null, success: false };

export function ShareRequestButton({ meetingId, wallHref }: { meetingId: string; wallHref: string }) {
  const router = useRouter();
  const [state, join, pending] = useActionState(
    orUnreachable(async (previous: ActionState, formData: FormData) => {
      const result = await joinPrayerWallAction(meetingId, previous, formData);
      if (result.success) router.push(wallHref);
      return result;
    }),
    initialState,
  );

  return (
    <div className="flex flex-col gap-2.5">
      <Button
        type="button"
        variant="quiet"
        disabled={pending}
        onClick={() => startTransition(() => join(new FormData()))}
      >
        Share a request
      </Button>
      {state.error && <p className="text-destructive text-sm">{state.error}</p>}
    </div>
  );
}
