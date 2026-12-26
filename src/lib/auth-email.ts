import { appendFileSync } from "node:fs";
import { Resend } from "resend";
import { env } from "@/lib/env";
import type { Env } from "@/lib/env";
import { logEmailSent, reportEmailFailure } from "@/lib/monitoring";

export function pickTransport({
  AUTH_EMAIL_FILE,
  RESEND_API_KEY,
}: Pick<Env, "AUTH_EMAIL_FILE" | "RESEND_API_KEY">): "file" | "resend" | "console" {
  if (AUTH_EMAIL_FILE) return "file";
  if (RESEND_API_KEY) return "resend";
  return "console";
}

export function signInEmail(otp: string) {
  return {
    subject: `${otp} is your Small Group sign-in code`,
    text: `Your Small Group sign-in code is:\n\n${otp}\n\nIt expires in 5 minutes. If you didn't request it, ignore this email.`,
  };
}

export async function sendAuthEmail({ to, otp }: { to: string; otp: string }) {
  const mode = pickTransport(env);
  if (mode === "file" && env.AUTH_EMAIL_FILE) {
    appendFileSync(env.AUTH_EMAIL_FILE, JSON.stringify({ to, otp }) + "\n");
    return;
  }
  if (mode === "resend") {
    const resend = new Resend(env.RESEND_API_KEY);
    try {
      const result = await resend.emails.send({
        from: env.AUTH_EMAIL_FROM ?? "Small Group <onboarding@resend.dev>",
        to,
        ...signInEmail(otp),
      });
      if (result.error) throw new Error(`Resend refused the sign-in email: ${result.error.name}`);
      logEmailSent(result.data.id);
    } catch (err) {
      reportEmailFailure(err);
      throw err;
    }
    return;
  }
  console.log(`\n[auth email] sign-in code for ${to}: ${otp}\n`);
}
