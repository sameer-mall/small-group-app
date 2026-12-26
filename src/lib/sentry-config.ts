import type { Breadcrumb, ErrorEvent, EventHint, ReplayFrameEvent } from "@sentry/nextjs";

const DATA_COLLECTION = {
  userInfo: false,
  cookies: false,
  httpHeaders: {
    request: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
    response: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
  },
  httpBodies: [],
  urlQueryParams: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
  genAI: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  graphQL: { document: false, variables: false },
};

const QUERY_PARAMS = /\nparams: [\s\S]*$/;

function scrubText(text: string): string {
  return text.replace(QUERY_PARAMS, "\nparams: [scrubbed]");
}

const LABEL_ATTRIBUTE = /\[(aria-label|title|alt)="[\s\S]*?"\](?=\[|\s>\s|$)/g;

export function scrubBreadcrumb<B extends Breadcrumb>(breadcrumb: B): B | null {
  if (breadcrumb.category === "console") return null;
  if (breadcrumb.message === undefined) return breadcrumb;
  let message = breadcrumb.message;
  if (breadcrumb.category?.startsWith("ui.")) {
    message = message.replace(LABEL_ATTRIBUTE, '[$1="[filtered]"]');
  }
  return { ...breadcrumb, message: scrubText(message) };
}

const CUSTOM_REPLAY_EVENT = 5;

export function scrubRecordingEvent(event: ReplayFrameEvent): ReplayFrameEvent | null {
  const type: number = event.type;
  if (type !== CUSTOM_REPLAY_EVENT || event.data.tag !== "breadcrumb") return event;
  const payload = scrubBreadcrumb(event.data.payload);
  return payload ? { ...event, data: { ...event.data, payload } } : null;
}

export function scrubEvent(event: ErrorEvent, hint: EventHint): ErrorEvent {
  for (const exception of event.exception?.values ?? []) {
    if (exception.value) exception.value = scrubText(exception.value);
  }
  if (event.message) event.message = scrubText(event.message);
  if (event.request) {
    delete event.request.data;
    delete event.request.cookies;
  }
  const nextjs = event.contexts?.nextjs;
  if (typeof nextjs?.request_path === "string") nextjs.request_path = nextjs.request_path.split("?")[0];
  const digest = errorDigest(hint.originalException);
  if (digest) event.tags = { ...event.tags, digest };
  return event;
}

export function errorDigest(error: unknown): string | undefined {
  return typeof error === "object" && error !== null && "digest" in error && typeof error.digest === "string"
    ? error.digest
    : undefined;
}

export function reachedErrorScreen(event: ErrorEvent): boolean {
  return typeof event.tags?.ref === "string";
}

export function isHeadlessBrowser(userAgent: string): boolean {
  return userAgent.includes("HeadlessChrome");
}

function nonBlank(value: string | undefined): string | undefined {
  return value === "" ? undefined : value;
}

export function sharedSentryOptions() {
  return {
    dsn: nonBlank(process.env.NEXT_PUBLIC_SENTRY_DSN),
    environment: nonBlank(process.env.NEXT_PUBLIC_VERCEL_ENV) ?? "local",
    dataCollection: DATA_COLLECTION,
    beforeSend: scrubEvent,
    beforeBreadcrumb: scrubBreadcrumb,
    ignoreSpans: [/^drizzle\./],
  };
}
