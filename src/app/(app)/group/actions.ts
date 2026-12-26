"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { formError } from "@/lib/form-error";
import {
  approveRequest,
  demoteMember,
  denyRequest,
  leaveGroup,
  promoteMember,
  removeMember,
  renameGroup,
  rotateInviteCode,
} from "@/lib/groups";
import { logRefusal } from "@/lib/monitoring";
import { notifyRequestApproved } from "@/lib/notifications";
import {
  displayNameForm,
  markWhatsNewSeen,
  releaseIdInput,
  updateDisplayName,
} from "@/lib/profile";

export interface ActionState {
  error: string | null;
  success: boolean;
}

interface MemberTarget {
  groupId: string;
  memberUserId: string;
}

const renameGroupForm = z.object({
  name: z
    .string({ error: "Group name can't be empty." })
    .trim()
    .min(1, "Group name can't be empty."),
});

function mapError(err: unknown): string {
  logRefusal(err);
  if (err instanceof Error) {
    if (err.message === "last-admin") {
      return "Promote another admin first. A group always needs one.";
    }
    if (err.message === "forbidden") {
      return "Only admins can do that.";
    }
    if (err.message === "not-found") {
      return "That didn't work. Try refreshing the page.";
    }
  }
  throw err;
}

export async function approveRequestAction(
  requestId: string,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  try {
    const { groupId, userId } = await approveRequest(user.id, requestId);
    after(() => notifyRequestApproved({ groupId, userId }));
  } catch (err) {
    return { error: mapError(err), success: false };
  }
  revalidatePath("/group");
  return { error: null, success: true };
}

export async function denyRequestAction(
  requestId: string,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  try {
    await denyRequest(user.id, requestId);
  } catch (err) {
    return { error: mapError(err), success: false };
  }
  revalidatePath("/group");
  return { error: null, success: true };
}

export async function promoteMemberAction(
  { groupId, memberUserId }: MemberTarget,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  try {
    await promoteMember(user.id, groupId, memberUserId);
  } catch (err) {
    return { error: mapError(err), success: false };
  }
  revalidatePath("/group");
  return { error: null, success: true };
}

export async function demoteMemberAction(
  { groupId, memberUserId }: MemberTarget,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  try {
    await demoteMember(user.id, groupId, memberUserId);
  } catch (err) {
    return { error: mapError(err), success: false };
  }
  revalidatePath("/group");
  return { error: null, success: true };
}

export async function removeMemberAction(
  { groupId, memberUserId }: MemberTarget,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  try {
    await removeMember(user.id, groupId, memberUserId);
  } catch (err) {
    return { error: mapError(err), success: false };
  }
  revalidatePath("/group");
  return { error: null, success: true };
}

export async function leaveGroupAction(
  groupId: string,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  try {
    await leaveGroup(user.id, groupId);
  } catch (err) {
    return { error: mapError(err), success: false };
  }
  revalidatePath("/group");
  redirect("/");
}

export async function renameGroupAction(
  groupId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const form = renameGroupForm.safeParse(Object.fromEntries(formData));
  if (!form.success) return { error: formError(form.error), success: false };
  try {
    await renameGroup(user.id, groupId, form.data.name);
  } catch (err) {
    return { error: mapError(err), success: false };
  }
  revalidatePath("/(app)", "layout");
  return { error: null, success: true };
}

export async function rotateInviteAction(
  groupId: string,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  try {
    await rotateInviteCode(user.id, groupId);
  } catch (err) {
    return { error: mapError(err), success: false };
  }
  revalidatePath("/group");
  return { error: null, success: true };
}

export async function updateDisplayNameAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const form = displayNameForm.safeParse(Object.fromEntries(formData));
  if (!form.success) return { error: formError(form.error), success: false };
  try {
    await updateDisplayName(user.id, form.data.name);
  } catch (err) {
    return { error: mapError(err), success: false };
  }
  revalidatePath("/(app)", "layout");
  return { error: null, success: true };
}

export async function markWhatsNewSeenAction(releaseId: number): Promise<void> {
  const user = await requireUser();
  const input = releaseIdInput.safeParse(releaseId);
  if (!input.success) return;
  try {
    await markWhatsNewSeen(user.id, input.data);
  } catch (err) {
    logRefusal(err);
    if (err instanceof Error && err.message === "not-found") return;
    throw err;
  }
}
