import * as Sentry from "@sentry/nextjs";
import type { Instrumentation } from "next";
import { flushAfterResponse, isRepeatReport } from "@/lib/monitoring";
import { sharedSentryOptions } from "@/lib/sentry-config";

export function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    Sentry.init({
      ...sharedSentryOptions(),
      includeLocalVariables: false,
    });
  }
}

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (isRepeatReport(error, request)) return;
  Sentry.captureRequestError(error, request, context);
  flushAfterResponse();
  await Sentry.flush(2000);
};
