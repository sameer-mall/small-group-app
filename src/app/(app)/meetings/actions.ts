"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { createMeeting, deleteMeeting, updateMeeting } from "@/lib/meetings";
import { logRefusal } from "@/lib/monitoring";
import { notifyMeetingCreated } from "@/lib/notifications";

export type ActionState = { error: string | null; success: boolean };

const NEEDS_TITLE_AND_DATE = "Add a title and a date.";

const meetingForm = z.object({
  title: z.string({ error: NEEDS_TITLE_AND_DATE }).trim().min(1, NEEDS_TITLE_AND_DATE),
  date: z
    .string({ error: NEEDS_TITLE_AND_DATE })
    .trim()
    .min(1, NEEDS_TITLE_AND_DATE)
    // A hand-crafted POST can send anything in `date`; without this check
    // Postgres raises an invalid-input error the user sees as a 500 rather
    // than a message.
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date."),
  // The Study field's "No study" is an empty value; no field at all (between
  // studies) means the same for a new meeting and no change for an edited one.
  studyId: z
    .string()
    .optional()
    .transform((id) => (id === "" ? null : id)),
});

// Editing and deleting are creator-or-admin, not member-at-large (see the
// spec's permission table), so "forbidden" from those needs its own copy. The
// page hides the menu from everyone else, but a member demoted since their
// last load can still reach here with a stale page.
const MANAGE_FORBIDDEN = "Only the meeting's creator or an admin can do that.";

// Domain functions throw plain Error("forbidden" | "not-found") — see
// src/lib/meetings.ts. Map the ones reachable from these actions to copy the
// UI can show inline; anything else rethrows and hits the default error
// boundary.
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
      // Doesn't name the Study field: with no current study, the refreshed
      // form has none.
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
  if (!form.success) return { error: form.error.issues[0].message, success: false };
  try {
    const { meetingId } = await createMeeting(user.id, groupId, form.data);
    // After the response: the save never waits on the push service.
    after(() => notifyMeetingCreated({ actorId: user.id, meetingId }));
  } catch (err) {
    const error = mapError(err);
    // The study may have finished since: refresh the Study field's choices.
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
  if (!form.success) return { error: form.error.issues[0].message, success: false };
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
  // Outside the try: redirect() signals by throwing, and catching that here
  // would turn a successful delete into an error message.
  redirect("/");
}
