"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requireUser } from "@/lib/dal";
import { formError } from "@/lib/form-error";
import { createGroup } from "@/lib/groups";
import type { ActionState } from "@/app/(app)/group/actions";

const createGroupForm = z.object({
  name: z
    .string({ error: "Give your group a name." })
    .trim()
    .min(1, "Give your group a name."),
});

export async function createGroupAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const form = createGroupForm.safeParse(Object.fromEntries(formData));
  if (!form.success) return { error: formError(form.error), success: false };

  const { groupId } = await createGroup(user.id, form.data.name);
  await auth.api.setActiveOrganization({
    body: { organizationId: groupId },
    headers: await headers(),
  });
  redirect("/");
}
