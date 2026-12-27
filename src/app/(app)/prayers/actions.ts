"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { formError } from "@/lib/form-error";
import { logRefusal } from "@/lib/monitoring";
import { notifyPrayersAssigned } from "@/lib/notifications";
import {
  assignPrayers,
  deletePrayerRequest,
  joinPrayerWall,
  leavePrayerWall,
  postPrayerRequest,
} from "@/lib/prayers";

export interface ActionState {
  error: string | null;
  success: boolean;
}

const prayerRequestForm = z.object({
  body: z
    .string({ error: "Write your request first." })
    .overwrite((body) => body.replace(/\r\n?/g, "\n"))
    .trim()
    .min(1, "Write your request first.")
    .max(1000, "Keep it under 1,000 characters."),
});

function mapError(err: unknown): string {
  logRefusal(err);
  if (err instanceof Error) {
    if (err.message === "session-closed") return "Prayers have already been assigned.";
    if (err.message === "forbidden") return "Only group members can do that.";
    if (err.message === "not-found") return "That didn't work. Try refreshing the page.";
    if (err.message === "too-few-requests") {
      return "Prayers can be assigned once two requests are in.";
    }
    if (err.message === "still-writing") {
      return "Prayers can be assigned once everyone writing a request has posted.";
    }
  }
  throw err;
}

function revalidateWall(meetingId: string) {
  revalidatePath(`/meetings/${meetingId}/prayers`);
  revalidatePath(`/meetings/${meetingId}`);
  revalidatePath("/");
}

function refused(err: unknown, meetingId: string): ActionState {
  const error = mapError(err);
  revalidateWall(meetingId);
  return { error, success: false };
}

export async function joinPrayerWallAction(
  meetingId: string,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  try {
    await joinPrayerWall(user.id, meetingId);
  } catch (err) {
    return refused(err, meetingId);
  }
  revalidateWall(meetingId);
  return { error: null, success: true };
}

export async function postPrayerRequestAction(
  meetingId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const form = prayerRequestForm.safeParse(Object.fromEntries(formData));
  if (!form.success) return { error: formError(form.error), success: false };
  try {
    await postPrayerRequest(user.id, meetingId, form.data);
  } catch (err) {
    return refused(err, meetingId);
  }
  revalidateWall(meetingId);
  return { error: null, success: true };
}

export async function deletePrayerRequestAction(
  meetingId: string,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  try {
    await deletePrayerRequest(user.id, meetingId);
  } catch (err) {
    return refused(err, meetingId);
  }
  revalidateWall(meetingId);
  return { error: null, success: true };
}

export async function leavePrayerWallAction(
  meetingId: string,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  try {
    await leavePrayerWall(user.id, meetingId);
  } catch (err) {
    return refused(err, meetingId);
  }
  revalidateWall(meetingId);
  return { error: null, success: true };
}

export async function assignPrayersAction(
  meetingId: string,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  let result: { assigned: boolean };
  try {
    result = await assignPrayers(user.id, meetingId);
  } catch (err) {
    return refused(err, meetingId);
  }
  if (result.assigned) after(() => notifyPrayersAssigned({ actorId: user.id, meetingId }));
  revalidateWall(meetingId);
  revalidatePath("/prayers");
  return { error: null, success: true };
}
