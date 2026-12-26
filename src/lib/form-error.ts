import type { z } from "zod";

export function formError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "That didn't work. Check what you entered and try again.";
}
