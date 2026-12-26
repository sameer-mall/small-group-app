"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/app/(app)/group/actions";
import { requireUser } from "@/lib/dal";
import { formError } from "@/lib/form-error";
import { logRefusal } from "@/lib/monitoring";
import { finishStudy, renameStudy, startStudy } from "@/lib/studies";

const NEEDS_NAME = "Give the study a name.";

const studyForm = z.object({
  title: z
    .string({ error: NEEDS_NAME })
    .trim()
    .min(1, NEEDS_NAME)
    .max(120, "Keep the name under 120 characters."),
});

function mapError(err: unknown): string {
  logRefusal(err);
  if (err instanceof Error) {
    if (err.message === "forbidden") return "Only admins can do that.";
    if (err.message === "not-found") return "That didn't work. Try refreshing the page.";
    if (err.message === "study-changed") {
      return "This group's current study just changed. Check it, then try again.";
    }
  }
  throw err;
}

function refreshScreens() {
  revalidatePath("/(app)", "layout");
}

async function run(save: () => Promise<unknown>): Promise<ActionState> {
  let error: string | null = null;
  try {
    await save();
  } catch (err) {
    error = mapError(err);
  }
  refreshScreens();
  return { error, success: error === null };
}

export async function startStudyAction(
  { groupId, finishing }: { groupId: string; finishing: string | null },
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const form = studyForm.safeParse(Object.fromEntries(formData));
  if (!form.success) return { error: formError(form.error), success: false };
  return run(() => startStudy(user.id, groupId, { title: form.data.title, finishing }));
}

export async function renameStudyAction(
  studyId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const form = studyForm.safeParse(Object.fromEntries(formData));
  if (!form.success) return { error: formError(form.error), success: false };
  return run(() => renameStudy(user.id, studyId, form.data.title));
}

export async function finishStudyAction(
  studyId: string,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  return run(() => finishStudy(user.id, studyId));
}
