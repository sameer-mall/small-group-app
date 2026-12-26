"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { orUnreachable } from "@/components/or-unreachable";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { setMealAction } from "@/app/(app)/meals/actions";
import type { ActionState } from "@/app/(app)/meals/actions";
import type { RecipeSummary } from "@/lib/recipes";
import { cn } from "@/lib/utils";

const initialState: ActionState = { error: null, success: false };

export function RecipeChoices({
  recipes,
  meetingId,
  currentRecipeId = null,
  onChosen,
  className,
}: {
  recipes: RecipeSummary[];
  meetingId: string;
  currentRecipeId?: string | null;
  onChosen: () => void;
  className?: string;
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
      <div className={cn("flex flex-col overflow-y-auto", className)} aria-busy={pending}>
        {recipes.map((recipe) => {
          const current = recipe.id === currentRecipeId;
          return (
            <div key={recipe.id} className="border-divider flex flex-col border-b last:border-b-0">
              <button
                type="button"
                onClick={() => choose(recipe.id)}
                disabled={pending || current}
                className={cn(
                  "min-h-tap flex w-full flex-col items-start justify-center py-2.5 text-left transition-opacity disabled:cursor-default",
                  pending && "opacity-50",
                )}
              >
                <span className="flex w-full items-baseline justify-between gap-3">
                  <span className="font-serif text-base font-semibold">{recipe.name}</span>
                  {current && (
                    <span className="text-tertiary tracking-label shrink-0 text-xs font-bold uppercase">
                      Current
                    </span>
                  )}
                </span>
                <span className="text-muted-foreground text-sm">
                  {recipe.itemCount} item{recipe.itemCount === 1 ? "" : "s"}
                </span>
              </button>
            </div>
          );
        })}
      </div>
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
      <DialogTrigger render={<Button size="block" />}>
        {label}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-serif text-xl font-semibold">Pick a recipe</DialogTitle>
        </DialogHeader>
        {recipes.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No recipes yet. Save one in the Recipes tab first.
          </p>
        ) : (
          <RecipeChoices
            recipes={recipes}
            meetingId={meetingId}
            onChosen={() => setOpen(false)}
            className="max-h-[60dvh]"
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
