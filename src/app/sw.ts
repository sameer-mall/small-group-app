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

// This declares the value of `injectionPoint` to TypeScript.
// `injectionPoint` is the string that will be replaced by the
// actual precache manifest. By default, this string is set to
// `"self.__SW_MANIFEST"`.
declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      // A page load of the home screen: the screen as it was last time, at
      // once, with the network's answer saved behind it
      // (src/lib/launch-copy.ts). The installed app opens here, on a server
      // function that may be starting and a database that may be waking.
      matcher: ({ request, url, sameOrigin }) =>
        sameOrigin && request.mode === "navigate" && isLaunchPath(url.pathname),
      handler: async ({ event, request, url }) => {
        const launch = event as FetchEvent;
        return answerLaunch({
          store: await caches.open(LAUNCH_CACHE),
          pathname: url.pathname,
          // The browser starts this request while the worker is still waking
          // (navigationPreload); use it rather than send a second.
          network: async () => ((await launch.preloadResponse) as Response | undefined) ?? fetch(request),
          keepAlive: (work) => launch.waitUntil(work),
        });
      },
    },
    {
      matcher: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/api/auth/"),
      handler: new NetworkOnly(),
    },
    {
      // A notification tap's group switch (src/app/open/route.ts). The default
      // rules would cache its redirect, and a cached redirect skips the switch.
      matcher: ({ url, sameOrigin }) => sameOrigin && url.pathname === "/open",
      handler: new NetworkOnly(),
    },
    ...defaultCache,
  ],
});

serwist.addEventListeners();

// A new service worker means a new build, and a saved screen points at the
// old build's scripts, which this worker no longer holds and the server no
// longer serves. Start over: the next launch fetches and saves anew.
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.delete(LAUNCH_CACHE));
});

// The page says the member is leaving the app (src/components/launch-copy.tsx).
self.addEventListener("message", (event) => {
  const data = event.data as { type?: unknown } | null;
  if (data?.type !== REFRESH_COPY) return;
  event.waitUntil(
    caches.open(LAUNCH_CACHE).then((store) =>
      refreshCopy({ store, fetchPage: (path) => fetch(path, { headers: { accept: "text/html" } }) }),
    ),
  );
});

// Web Push. The payload is { title, body, url, tag? } (src/lib/push.ts), encrypted
// end to end, so this is the first place it's readable. A payload that fails
// to parse is a bug, not something to show a member: skip it.
type PushPayload = { title: string; body: string; url: string; tag?: string };

self.addEventListener("push", (event) => {
  let payload: PushPayload;
  try {
    payload = event.data!.json() as PushPayload;
    if (!payload.title || !payload.body || !payload.url) return;
  } catch {
    return;
  }
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/icons/icon-192.png",
      data: { url: payload.url },
      // A tagged notification replaces the earlier one with the same tag.
      // renotify still alerts for the replacement, since it says something new.
      ...(payload.tag ? { tag: payload.tag, renotify: true } : {}),
    }),
  );
});

// Tapping a notification lands on the thing it was about, in the already-open
// app window when there is one.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data as { url?: string } | undefined)?.url ?? "/";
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
