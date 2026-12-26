import * as Sentry from "@sentry/nextjs";

interface Reporter {
  name: string;
  email: string;
}

let reporter: Reporter | null = null;

export function identifyUser(user: { id: string; name: string; email: string }) {
  Sentry.setUser({ id: user.id });
  reporter = { name: user.name, email: user.email };
}

export function forgetUser() {
  Sentry.setUser(null);
  reporter = null;
}

export function startProblemReport() {
  void Sentry.getReplay()?.flush();
}

export function sendProblemReport(message: string, associatedEventId?: string) {
  Sentry.captureFeedback(
    { message, ...(reporter ?? {}), ...(associatedEventId ? { associatedEventId } : {}) },
    { includeReplay: true },
  );
}

const REFERENCE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function makeReference(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (byte) => REFERENCE_ALPHABET[byte % REFERENCE_ALPHABET.length]).join("");
}
