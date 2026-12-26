"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { formError } from "@/lib/form-error";
import { logRefusal } from "@/lib/monitoring";
import { notifyRecipeAdded } from "@/lib/notifications";
import { createRecipe, deleteRecipe, updateRecipe } from "@/lib/recipes";

export interface ActionState {
  error: string | null;
  success: boolean;
}

function mapError(err: unknown): string {
  logRefusal(err);
  if (err instanceof Error) {
    if (err.message === "forbidden") {
      return "Only group members can do that.";
    }
    if (err.message === "not-found") {
      return "That didn't work. Try refreshing the page.";
    }
  }
  throw err;
}

const recipeForm = z.object({
  name: z
    .string({ error: "Add a name for the recipe." })
    .trim()
    .min(1, "Add a name for the recipe."),
  items: z
    .array(z.string().trim())
    .overwrite((items) => items.filter(Boolean))
    .min(1, "Add at least one item."),
});

function parseRecipe(formData: FormData) {
  return recipeForm.safeParse({ name: formData.get("name"), items: formData.getAll("item") });
}

export async function createRecipeAction(
  groupId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const form = parseRecipe(formData);
  if (!form.success) return { error: formError(form.error), success: false };

  try {
    const { recipeId } = await createRecipe(user.id, groupId, form.data);
    after(() => notifyRecipeAdded({ actorId: user.id, recipeId }));
  } catch (err) {
    return { error: mapError(err), success: false };
  }
  revalidatePath("/recipes");
  redirect("/recipes");
}

export async function updateRecipeAction(
  recipeId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const form = parseRecipe(formData);
  if (!form.success) return { error: formError(form.error), success: false };

  try {
    await updateRecipe(user.id, recipeId, form.data);
  } catch (err) {
    return { error: mapError(err), success: false };
  }
  revalidatePath("/recipes");
  revalidatePath(`/recipes/${recipeId}`);
  redirect(`/recipes/${recipeId}`);
}

export async function deleteRecipeAction(
  recipeId: string,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  try {
    await deleteRecipe(user.id, recipeId);
  } catch (err) {
    return { error: mapError(err), success: false };
  }
  revalidatePath("/recipes");
  redirect("/recipes");
}
