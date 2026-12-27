"use client";

import { useActionState, useState } from "react";
import type { KeyboardEvent } from "react";
import { XIcon } from "lucide-react";
import { ListCard } from "@/components/list-card";
import { orUnreachable } from "@/components/or-unreachable";
import { changeRow, removeRow, startingRows } from "@/components/recipe-rows";
import { Section } from "@/components/section";
import { submitTo } from "@/components/submit-form";
import { Button } from "@/components/ui/button";
import { createRecipeAction, updateRecipeAction } from "@/app/(app)/recipes/actions";
import type { ActionState } from "@/app/(app)/recipes/actions";
import type { Recipe } from "@/lib/recipes";

const initialState: ActionState = { error: null, success: false };

function moveToNextField(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
  event.preventDefault();
  const fields = [...(event.currentTarget.form?.querySelectorAll("input") ?? [])];
  fields.at(fields.indexOf(event.currentTarget) + 1)?.focus();
}

export function RecipeForm({ groupId, recipe }: { groupId: string; recipe?: Recipe }) {
  const [rows, setRows] = useState(() => startingRows(recipe?.items.map((item) => item.label) ?? []));

  const [state, formAction, pending] = useActionState(
    orUnreachable(
      recipe ? updateRecipeAction.bind(null, recipe.id) : createRecipeAction.bind(null, groupId),
    ),
    initialState,
  );

  return (
    <form onSubmit={submitTo(formAction)} className="flex flex-col gap-6">
      <div className="flex flex-col gap-[7px]">
        <label htmlFor="recipe-name" className="text-sm font-semibold">
          Name
        </label>
        <input
          id="recipe-name"
          name="name"
          aria-label="Recipe name"
          defaultValue={recipe?.name}
          placeholder="Taco night"
          required
          enterKeyHint="next"
          onKeyDown={moveToNextField}
          className="bg-card border-border focus:border-primary rounded-input h-[50px] w-full border-[1.5px] px-4 text-base outline-none"
        />
      </div>

      <Section title="Items">
        <ListCard>
          {rows.map((row, index) => {
            const isLast = index === rows.length - 1;
            return (
              <li key={row.key} className="flex min-h-14 items-center gap-2">
                <input
                  name="item"
                  aria-label={`Item ${index + 1}`}
                  value={row.value}
                  onChange={(event) => setRows(changeRow(rows, row.key, event.target.value))}
                  onKeyDown={moveToNextField}
                  placeholder={isLast ? "Add an item" : "Item"}
                  enterKeyHint="next"
                  className="h-tap min-w-0 flex-1 bg-transparent text-base outline-none"
                />
                {!isLast && (
                  <Button
                    type="button"
                    variant="quiet"
                    size="icon"
                    onClick={() => setRows(removeRow(rows, row.key))}
                    aria-label={`Remove ${row.value.trim() || `item ${index + 1}`}`}
                  >
                    <XIcon />
                  </Button>
                )}
              </li>
            );
          })}
        </ListCard>
      </Section>

      <div className="flex flex-col gap-2.5">
        {state.error && <p className="text-destructive text-sm">{state.error}</p>}
        <Button type="submit" disabled={pending}>
          Save recipe
        </Button>
      </div>
    </form>
  );
}
