"use client";

import { startTransition, useActionState, useOptimistic, useState } from "react";
import { XIcon } from "lucide-react";
import { MealSlotAvatar } from "@/components/meal-slot-avatar";
import type { Claim, Viewer } from "@/components/meal-slot-avatar";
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
  viewer,
  isAdmin,
}: {
  item: MealPlanItem;
  meetingId: string;
  viewer: Viewer;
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
  const mine = optimistic.by === viewer.id;

  function onClaim() {
    startTransition(() => {
      setOptimistic({ by: viewer.id, name: viewer.name, image: viewer.image });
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
    (item.addedBy === viewer.id || isAdmin);

  const claimant = mine ? "You" : optimistic.name;

  return (
    <li>
      <div className="flex min-h-16 flex-wrap items-center gap-x-3 gap-y-2 py-2">
        <MealSlotAvatar claim={optimistic} />
        <span className="flex min-w-28 flex-1 flex-col gap-0.5">
          <span className="text-base leading-[1.3] font-medium break-words">{item.label}</span>
          {claimed && (
            <span className="text-muted-foreground text-sm leading-[1.35] break-words">{claimant}</span>
          )}
        </span>
        {(!claimed || mine) && (
          <span className="ml-auto flex shrink-0 items-center gap-3">
            {claimed ? (
              <Button type="button" variant="quiet" size="small" onClick={onRelease}>
                Release
              </Button>
            ) : (
              <Button type="button" size="small" onClick={onClaim}>
                Claim
              </Button>
            )}
            {canRemove && (
              <Button
                type="button"
                variant="quiet"
                size="icon"
                onClick={() => startTransition(() => remove(new FormData()))}
                aria-label={`Remove ${item.label}`}
              >
                <XIcon />
              </Button>
            )}
          </span>
        )}
      </div>
      {error && <p className="text-destructive pb-3 pl-12 text-sm">{error}</p>}
    </li>
  );
}
