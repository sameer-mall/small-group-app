"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { orUnreachable } from "@/components/or-unreachable";
import { ListButton } from "@/components/list-card";
import { BottomSheet } from "@/components/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { setMealAction } from "@/app/(app)/meals/actions";
import type { ActionState } from "@/app/(app)/meals/actions";
import type { RecipeSummary } from "@/lib/recipes";
import { itemCountLabel } from "@/lib/recipe-display";

const initialState: ActionState = { error: null, success: false };

export function RecipeChoices({
  recipes,
  meetingId,
  currentRecipeId = null,
  onChosen,
}: {
  recipes: RecipeSummary[];
  meetingId: string;
  currentRecipeId?: string | null;
  onChosen: () => void;
}) {
  const saving = useRef(false);
  const [state, action, pending] = useActionState(
    async (_prev: ActionState, recipeId: string) => {
      try {
        const result = await orUnreachable(setMealAction)(meetingId, recipeId);
        if (result.success) onChosen();
        return result;
      } finally {
        saving.current = false;
      }
    },
    initialState,
  );

  function choose(recipeId: string) {
    if (saving.current) return;
    saving.current = true;
    startTransition(() => action(recipeId));
  }

  return (
    <>
      {state.error && <p className="text-destructive text-xs">{state.error}</p>}
      <ul className="divide-divider -my-2 flex max-h-[45dvh] flex-col divide-y overflow-y-auto" aria-busy={pending}>
        {recipes.map((recipe) => {
          const current = recipe.id === currentRecipeId;
          return (
            <ListButton
              key={recipe.id}
              title={recipe.name}
              detail={itemCountLabel(recipe.itemCount)}
              serif
              trailing={current && <span className="text-muted-foreground text-sm">Current</span>}
              chevron={false}
              disabled={pending || current}
              onClick={() => choose(recipe.id)}
            />
          );
        })}
      </ul>
    </>
  );
}

export function RecipePicker({
  meetingId,
  recipes,
  label = "Pick a recipe",
}: {
  meetingId: string;
  recipes: RecipeSummary[];
  label?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        {label}
      </DialogTrigger>
      <BottomSheet title="Pick a recipe">
        {recipes.length === 0 ? (
          <p className="text-muted-foreground text-detail">
            No recipes yet. Save one in the Recipes tab first.
          </p>
        ) : (
          <RecipeChoices recipes={recipes} meetingId={meetingId} onChosen={() => setOpen(false)} />
        )}
      </BottomSheet>
    </Dialog>
  );
}
