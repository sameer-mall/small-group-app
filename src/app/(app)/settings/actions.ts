"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAccount, requireUser } from "@/lib/dal";
import { formError } from "@/lib/form-error";
import { avatarForm, removeAvatar, saveAvatar, UNREADABLE_PHOTO } from "@/lib/avatars";
import { logRefusal } from "@/lib/monitoring";
import { PASSKEY_COOKIE, removePasskey } from "@/lib/passkeys";
import { deleteSubscription, pushSubscriptionInput, saveSubscription } from "@/lib/push";
import type { ActionState } from "@/app/(app)/group/actions";

export interface SubscribeState {
  error: string | null;
}

export async function subscribeAction(input: unknown): Promise<SubscribeState> {
  const user = await requireUser();
  const parsed = pushSubscriptionInput.safeParse(input);
  if (!parsed.success) return { error: formError(parsed.error) };
  try {
    await saveSubscription(user.id, parsed.data);
  } catch (err) {
    logRefusal(err);
    throw err;
  }
  return { error: null };
}

const endpointInput = z.url({ protocol: /^https$/ });

export async function unsubscribeAction(endpoint: string): Promise<void> {
  const user = await requireUser();
  const parsed = endpointInput.safeParse(endpoint);
  if (!parsed.success) return;
  await deleteSubscription(user.id, parsed.data);
}

function mapAvatarError(err: unknown): string {
  logRefusal(err);
  if (err instanceof Error) {
    if (err.message === "unreadable-image") return UNREADABLE_PHOTO;
    if (err.message === "unavailable") return "Photos aren't available right now.";
    if (err.message === "not-found") return "That didn't work. Try refreshing the page.";
  }
  throw err;
}

function revalidateAvatars() {
  revalidatePath("/(app)", "layout");
  revalidatePath("/welcome");
}

export async function updateAvatarAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const account = await requireAccount();
  const form = avatarForm.safeParse(Object.fromEntries(formData));
  if (!form.success) return { error: formError(form.error), success: false };
  try {
    await saveAvatar(account.id, Buffer.from(await form.data.photo.arrayBuffer()));
  } catch (err) {
    return { error: mapAvatarError(err), success: false };
  }
  revalidateAvatars();
  return { error: null, success: true };
}

export async function removeAvatarAction(
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const account = await requireAccount();
  try {
    await removeAvatar(account.id);
  } catch (err) {
    return { error: mapAvatarError(err), success: false };
  }
  revalidateAvatars();
  return { error: null, success: true };
}

const removePasskeyForm = z.object({ id: z.string({ error: "That sign-in wasn't found." }).min(1) });

function mapPasskeyError(err: unknown): string {
  logRefusal(err);
  if (err instanceof Error && err.message === "not-found") {
    return "That sign-in was already removed. Refresh to see the current list.";
  }
  throw err;
}

export async function removePasskeyAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const form = removePasskeyForm.safeParse(Object.fromEntries(formData));
  if (!form.success) return { error: formError(form.error), success: false };
  try {
    await removePasskey(user.id, form.data.id);
  } catch (err) {
    return { error: mapPasskeyError(err), success: false };
  }
  const jar = await cookies();
  if (jar.get(PASSKEY_COOKIE)?.value === form.data.id) jar.delete(PASSKEY_COOKIE);
  revalidatePath("/(app)", "layout");
  return { error: null, success: true };
}
