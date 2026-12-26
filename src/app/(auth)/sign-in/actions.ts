"use server";

import { cookies } from "next/headers";
import { PASSKEY_COOKIE } from "@/lib/passkeys";

export async function forgetPasskeyAction(): Promise<void> {
  (await cookies()).delete(PASSKEY_COOKIE);
}
