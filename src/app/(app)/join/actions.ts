"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { requireUser } from "@/lib/dal";
import { requestToJoin } from "@/lib/groups";
import { logRefusal } from "@/lib/monitoring";
import { notifyJoinRequested } from "@/lib/notifications";
import type { ActionState } from "@/app/(app)/group/actions";

export async function requestToJoinAction(
  code: string,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser(`/join/${code}`);

  try {
    const { groupId, created } = await requestToJoin(user.id, code);
    if (created) after(() => notifyJoinRequested({ groupId, requesterId: user.id }));
  } catch (err) {
    logRefusal(err);
    if (err instanceof Error && err.message === "already-member") {
      redirect("/");
    }
    if (!(err instanceof Error && err.message === "not-found")) {
      throw err;
    }
  }

  redirect(`/join/${code}`);
}
