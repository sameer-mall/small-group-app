"use client";

import { startTransition, useActionState } from "react";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { orUnreachable } from "@/components/or-unreachable";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { deleteRecipeAction } from "@/app/(app)/recipes/actions";
import type { ActionState } from "@/app/(app)/recipes/actions";

const initialState: ActionState = { error: null, success: false };

export function RecipeDeleteButton({ recipeId }: { recipeId: string }) {
  const [state, action, pending] = useActionState(
    orUnreachable(deleteRecipeAction.bind(null, recipeId)),
    initialState,
  );

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="danger" />}>Delete recipe</DialogTrigger>
      <ConfirmSheet
        title="Delete this recipe?"
        description="Meals already planned from it keep their own items."
        action="Delete recipe"
        variant="danger"
        pending={pending}
        error={state.error}
        onConfirm={() => startTransition(() => action(new FormData()))}
      />
    </Dialog>
  );
}
