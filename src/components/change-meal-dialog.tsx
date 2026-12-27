"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogTrigger } from "@/components/ui/dialog";
import { RecipeChoices } from "@/components/recipe-picker";
import type { RecipeSummary } from "@/lib/recipes";

export function ChangeMealDialog({
  meetingId,
  recipes,
  currentRecipeId,
  hasClaims,
}: {
  meetingId: string;
  recipes: RecipeSummary[];
  currentRecipeId: string | null;
  hasClaims: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="quiet" size="small" />} aria-label="Change recipe">
        Change
      </DialogTrigger>
      <BottomSheet
        title="Change recipe"
        description={hasClaims ? "This clears the current items and everyone's claims." : undefined}
      >
        {recipes.length === 0 ? (
          <p className="text-muted-foreground text-detail">
            No recipes yet. Add one in the Recipes tab.
          </p>
        ) : (
          <RecipeChoices
            recipes={recipes}
            meetingId={meetingId}
            currentRecipeId={currentRecipeId}
            onChosen={() => setOpen(false)}
          />
        )}
        <DialogClose render={<Button type="button" variant="quiet" autoFocus />}>Cancel</DialogClose>
      </BottomSheet>
    </Dialog>
  );
}
