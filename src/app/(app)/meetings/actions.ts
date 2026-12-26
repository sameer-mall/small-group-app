"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { formError } from "@/lib/form-error";
import { createMeeting, deleteMeeting, updateMeeting } from "@/lib/meetings";
import { logRefusal } from "@/lib/monitoring";
import { notifyMeetingCreated } from "@/lib/notifications";

export interface ActionState {
  error: string | null;
  success: boolean;
}

const NEEDS_TITLE_AND_DATE = "Add a title and a date.";

const meetingForm = z.object({
  title: z.string({ error: NEEDS_TITLE_AND_DATE }).trim().min(1, NEEDS_TITLE_AND_DATE),
  date: z
    .string({ error: NEEDS_TITLE_AND_DATE })
    .trim()
    .min(1, NEEDS_TITLE_AND_DATE)
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date."),
  studyId: z
    .string()
    .optional()
    .transform((id) => (id === "" ? null : id)),
});

const MANAGE_FORBIDDEN = "Only the meeting's creator or an admin can do that.";

function mapError(err: unknown, forbidden = "Only group members can do that."): string {
  logRefusal(err);
  if (err instanceof Error) {
    if (err.message === "forbidden") {
      return forbidden;
    }
    if (err.message === "not-found" || err.message === "study-not-found") {
      return "That didn't work. Try refreshing the page.";
    }
    if (err.message === "study-ended") {
      return "That study just finished, so this meeting wasn't saved. Try again to plan it without that study.";
    }
  }
  throw err;
}

export async function createMeetingAction(
  groupId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const form = meetingForm.safeParse(Object.fromEntries(formData));
  if (!form.success) return { error: formError(form.error), success: false };
  try {
    const { meetingId } = await createMeeting(user.id, groupId, form.data);
    after(() => notifyMeetingCreated({ actorId: user.id, meetingId }));
  } catch (err) {
    const error = mapError(err);
    revalidatePath("/");
    return { error, success: false };
  }
  revalidatePath("/");
  return { error: null, success: true };
}

export async function updateMeetingAction(
  meetingId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const form = meetingForm.safeParse(Object.fromEntries(formData));
  if (!form.success) return { error: formError(form.error), success: false };
  try {
    await updateMeeting(user.id, meetingId, form.data);
  } catch (err) {
    return { error: mapError(err, MANAGE_FORBIDDEN), success: false };
  }
  revalidatePath(`/meetings/${meetingId}`);
  revalidatePath("/");
  return { error: null, success: true };
}

export async function deleteMeetingAction(
  meetingId: string,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  try {
    await deleteMeeting(user.id, meetingId);
  } catch (err) {
    return { error: mapError(err, MANAGE_FORBIDDEN), success: false };
  }
  revalidatePath("/");
  redirect("/");
}
