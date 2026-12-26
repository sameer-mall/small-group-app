/// <reference lib="esnext" />
/// <reference lib="webworker" />
import { defaultCache } from "@serwist/turbopack/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { NetworkOnly, Serwist } from "serwist";
import {
  LAUNCH_CACHE,
  REFRESH_COPY,
  answerLaunch,
  isLaunchPath,
  refreshCopy,
} from "../lib/launch-copy";
import { isRecord } from "../lib/is-record";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

function launchEvent(event: ExtendableEvent) {
  return {
    waitUntil: (work: Promise<unknown>) => event.waitUntil(work),
    preload: async (): Promise<Response | undefined> => {
      if (!(event instanceof FetchEvent)) return undefined;
      const preloaded: unknown = await event.preloadResponse;
      return preloaded instanceof Response ? preloaded : undefined;
    },
  };
}

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      matcher: ({ request, url, sameOrigin }) =>
        sameOrigin && request.mode === "navigate" && isLaunchPath(url.pathname),
      handler: async ({ event, request, url }) => {
        const { waitUntil, preload } = launchEvent(event);
        return answerLaunch({
          store: await caches.open(LAUNCH_CACHE),
          pathname: url.pathname,
          network: async () => (await preload()) ?? fetch(request),
          keepAlive: waitUntil,
        });
      },
    },
    {
      matcher: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/api/auth/"),
      handler: new NetworkOnly(),
    },
    {
      matcher: ({ url, sameOrigin }) => sameOrigin && url.pathname === "/open",
      handler: new NetworkOnly(),
    },
    ...defaultCache,
  ],
});

serwist.addEventListeners();

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.delete(LAUNCH_CACHE));
});

self.addEventListener("message", (event) => {
  const data: unknown = event.data;
  if (!isRecord(data) || data.type !== REFRESH_COPY) return;
  event.waitUntil(
    caches.open(LAUNCH_CACHE).then((store) =>
      refreshCopy({ store, fetchPage: (path) => fetch(path, { headers: { accept: "text/html" } }) }),
    ),
  );
});

interface PushPayload {
  title: string;
  body: string;
  url: string;
  tag: string;
}

const text = (value: unknown) => (typeof value === "string" ? value : "");

function readPayload(data: PushMessageData | null): PushPayload | null {
  try {
    const raw: unknown = data?.json();
    if (!isRecord(raw)) return null;
    const payload = { title: text(raw.title), body: text(raw.body), url: text(raw.url), tag: text(raw.tag) };
    return payload.title && payload.body && payload.url ? payload : null;
  } catch {
    return null;
  }
}

self.addEventListener("push", (event) => {
  const payload = readPayload(event.data);
  if (!payload) return;
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/icons/icon-192.png",
      data: { url: payload.url },
      ...(payload.tag ? { tag: payload.tag, renotify: true } : {}),
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data: unknown = event.notification.data;
  const url = isRecord(data) && typeof data.url === "string" ? data.url : "/";
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const existing = windows[0];
      if (existing) {
        await existing.focus();
        await existing.navigate(url);
        return;
      }
      await self.clients.openWindow(url);
    })(),
  );
});
