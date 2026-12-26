import * as Sentry from "@sentry/nextjs";
import { isHeadlessBrowser, reachedErrorScreen, scrubRecordingEvent, sharedSentryOptions } from "@/lib/sentry-config";

Sentry.init({
  ...sharedSentryOptions(),
  enabled: !isHeadlessBrowser(navigator.userAgent),
  integrations: [
    Sentry.replayIntegration({
      maskAllText: true,
      maskAllInputs: true,
      blockAllMedia: true,
      networkDetailAllowUrls: [],
      maskAttributes: ["title", "placeholder", "aria-label", "alt"],
      beforeAddRecordingEvent: scrubRecordingEvent,
      beforeErrorSampling: reachedErrorScreen,
    }),
  ],
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 1.0,
});
