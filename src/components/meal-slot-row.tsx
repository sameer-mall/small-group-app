"use client";

import { startTransition, useActionState, useOptimistic, useState } from "react";
import { XIcon } from "lucide-react";
import { MealSlotAvatar } from "@/components/meal-slot-avatar";
import type { Claim } from "@/components/meal-slot-avatar";
import { orUnreachable } from "@/components/or-unreachable";
import { Button } from "@/components/ui/button";
import {
  claimItemAction,
  releaseItemAction,
  removeAdhocItemAction,
} from "@/app/(app)/meals/actions";
import type { ActionState } from "@/app/(app)/meals/actions";
import type { MealPlanItem } from "@/lib/meals";

const initialState: ActionState = { error: null, success: false };

export function MealSlotRow({
  item,
  meetingId,
  currentUserId,
  isAdmin,
}: {
  item: MealPlanItem;
  meetingId: string;
  currentUserId: string;
  isAdmin: boolean;
}) {
  const target = { meetingId, itemId: item.id };
  const [claimState, claim] = useActionState(
    orUnreachable(claimItemAction.bind(null, target)),
    initialState,
  );
  const [releaseState, release] = useActionState(
    orUnreachable(releaseItemAction.bind(null, target)),
    initialState,
  );
  const [removeState, remove] = useActionState(
    orUnreachable(removeAdhocItemAction.bind(null, target)),
    initialState,
  );

  const truth: Claim = {
    by: item.claimedBy,
    name: item.claimedByName,
    image: item.claimedByImage,
  };
  const [optimistic, setOptimistic] = useOptimistic(truth, (_, next: Claim) => next);

  const failed = [claimState, releaseState, removeState].find((state) => state.error) ?? null;
  const [errorContext, setErrorContext] = useState<{
    state: ActionState | null;
    truthBy: string | null;
  }>({ state: null, truthBy: null });
  if (failed !== errorContext.state) {
    setErrorContext({ state: failed, truthBy: truth.by });
  }
  const error = failed && errorContext.truthBy === truth.by ? failed.error : null;

  const claimed = optimistic.by !== null;
  const mine = optimistic.by === currentUserId;

  function onClaim() {
    startTransition(() => {
      setOptimistic({ by: currentUserId, name: "You", image: null });
      claim(new FormData());
    });
  }

  function onRelease() {
    startTransition(() => {
      setOptimistic({ by: null, name: null, image: null });
      release(new FormData());
    });
  }

  const canRemove =
    item.source === "adhoc" &&
    !claimed &&
    (item.addedBy === currentUserId || isAdmin);

  return (
    <div className="border-divider flex flex-col border-b last:border-b-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
        <MealSlotAvatar claim={optimistic} mine={mine} />

        <span className="min-w-28 flex-1 text-[15px] break-words">{item.label}</span>

        <div className="min-h-tap ml-auto flex shrink-0 items-center gap-1.5">
          {!claimed && (
            <Button type="button" size="pill" onClick={onClaim}>
              Claim
            </Button>
          )}
          {claimed && mine && (
            <Button type="button" variant="secondary" size="pill" onClick={onRelease}>
              Release
            </Button>
          )}
          {claimed && !mine && (
            <span className="text-muted-foreground text-sm">{optimistic.name}</span>
          )}
          {canRemove && (
            <Button
              type="button"
              variant="neutral"
              size="icon"
              onClick={() => startTransition(() => remove(new FormData()))}
              aria-label={`Remove ${item.label}`}
            >
              <XIcon />
            </Button>
          )}
        </div>
      </div>
      {error && <p className="text-destructive pb-2 text-xs">{error}</p>}
    </div>
  );
}
