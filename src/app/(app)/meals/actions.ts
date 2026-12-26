"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { formError } from "@/lib/form-error";
import { addAdhocItem, claimItem, releaseItem, removeAdhocItem, setMeal } from "@/lib/meals";
import { logRefusal } from "@/lib/monitoring";
import { notifyMealSet } from "@/lib/notifications";

export interface ActionState {
  error: string | null;
  success: boolean;
}

interface ItemTarget {
  meetingId: string;
  itemId: string;
}

const adhocItemForm = z.object({
  label: z
    .string({ error: "Add a name for the item." })
    .trim()
    .min(1, "Add a name for the item."),
});

function mapError(err: unknown, forbidden = "Only group members can do that."): string {
  logRefusal(err);
  if (err instanceof Error) {
    if (err.message === "already-claimed") {
      return "Someone just claimed that one.";
    }
    if (err.message === "not-claimed") {
      return "That isn't yours to release.";
    }
    if (err.message === "forbidden") {
      return forbidden;
    }
    if (err.message === "not-found") {
      return "That didn't work. Try refreshing the page.";
    }
  }
  throw err;
}

export async function setMealAction(
  meetingId: string,
  recipeId: string,
): Promise<ActionState> {
  const user = await requireUser();
  try {
    const { changed } = await setMeal(user.id, meetingId, recipeId);
    if (changed) after(() => notifyMealSet({ actorId: user.id, meetingId }));
  } catch (err) {
    return { error: mapError(err), success: false };
  }
  revalidatePath(`/meetings/${meetingId}`);
  return { error: null, success: true };
}

export async function claimItemAction(
  { meetingId, itemId }: ItemTarget,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  try {
    await claimItem(user.id, itemId);
  } catch (err) {
    return { error: mapError(err), success: false };
  }
  revalidatePath(`/meetings/${meetingId}`);
  return { error: null, success: true };
}

export async function releaseItemAction(
  { meetingId, itemId }: ItemTarget,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  try {
    await releaseItem(user.id, itemId);
  } catch (err) {
    return { error: mapError(err), success: false };
  }
  revalidatePath(`/meetings/${meetingId}`);
  return { error: null, success: true };
}

const REMOVE_FORBIDDEN = "Only the person who added it, or an admin, can remove it.";

export async function addAdhocItemAction(
  meetingId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const form = adhocItemForm.safeParse(Object.fromEntries(formData));
  if (!form.success) return { error: formError(form.error), success: false };
  try {
    await addAdhocItem(user.id, meetingId, form.data.label);
  } catch (err) {
    return { error: mapError(err), success: false };
  }
  revalidatePath(`/meetings/${meetingId}`);
  return { error: null, success: true };
}

export async function removeAdhocItemAction(
  { meetingId, itemId }: ItemTarget,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  try {
    await removeAdhocItem(user.id, itemId);
  } catch (err) {
    return { error: mapError(err, REMOVE_FORBIDDEN), success: false };
  }
  revalidatePath(`/meetings/${meetingId}`);
  return { error: null, success: true };
}
