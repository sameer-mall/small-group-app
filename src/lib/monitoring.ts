import * as Sentry from "@sentry/nextjs";
import { after } from "next/server";
import type { Instrumentation } from "next";
import { errorDigest } from "@/lib/sentry-config";

export function flushAfterResponse() {
  try {
    after(() => Sentry.flush(2000));
  } catch {
  }
}

const REFUSAL_CODE = /^[a-z]+(-[a-z]+)*$/;

export function logRefusal(err: unknown) {
  if (err instanceof Error && REFUSAL_CODE.test(err.message)) {
    Sentry.logger.warn("Action refused", { reason: err.message });
    flushAfterResponse();
  }
}

export function logEmailSent(resendId: string) {
  Sentry.logger.info("Sign-in code email sent", { resendId });
  flushAfterResponse();
}

export function reportEmailFailure(err: unknown) {
  Sentry.captureException(err, { tags: { area: "sign-in-email" } });
  flushAfterResponse();
}

export function logPushSent(event: string, counts: { attempted: number; failed: number }) {
  Sentry.logger.info("Push sent", { event, ...counts });
  flushAfterResponse();
}

export function logPushRejected(subscriptionId: string, statusCode: number) {
  Sentry.logger.warn("Push rejected", { subscriptionId, statusCode });
  flushAfterResponse();
}

export function reportPushFailure(err: unknown) {
  Sentry.captureException(err, { tags: { area: "push" } });
  flushAfterResponse();
}

export function reportAvatarCleanupFailure(err: unknown) {
  Sentry.captureException(err, { tags: { area: "avatar" } });
  flushAfterResponse();
}

const seenDigests = new Map<string, number>();
const REPEAT_REPORT_WINDOW_MS = 10_000;

type ErrorRequest = Parameters<Instrumentation.onRequestError>[1];

export function isRepeatReport(error: unknown, request: ErrorRequest, now = Date.now()): boolean {
  const digest = errorDigest(error);
  if (!digest) return false;

  for (const [key, firstSeenAt] of seenDigests) {
    if (now - firstSeenAt > REPEAT_REPORT_WINDOW_MS) seenDigests.delete(key);
  }

  const vercelId = request.headers["x-vercel-id"];
  const key = `${digest}:${typeof vercelId === "string" ? vercelId : request.path}`;
  if (seenDigests.has(key)) return true;
  seenDigests.set(key, now);
  return false;
}
