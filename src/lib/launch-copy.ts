// Launch copies: the app opens showing the home screen as it was last time,
// then catches up.
//
// A cold launch waits on a server function starting and the database waking,
// seconds in which the screen used to be blank. The service worker
// (src/app/sw.ts) keeps a copy of the home screen's HTML and answers a launch
// with it straight away, fetching a new copy behind it. The page then notices
// it is a copy and refreshes in place (src/components/launch-copy.tsx).
//
// Only the home screen, `/`, where the installed app opens. Its content is
// links, and a stale link at worst leads to a meeting that is gone. Other
// screens act on what they show, and a copy can show a button for something
// that has since changed: Approve, for a request already approved, would
// approve nothing while the request that came in since waits unseen. They get
// the layout's frame and skeleton instead (src/app/(app)/layout.tsx).
//
// A copy holds whatever was on the screen, so it goes when the member does:
// signing out clears every cache (src/components/sign-out-button.tsx), and the
// copy is dropped as soon as the server answers the home screen with a
// redirect (signed out, or sent to Welcome). A new deploy drops it too, since
// an old page points at scripts the new build no longer has (src/app/sw.ts).
//
// Shared by the service worker and the page, so no DOM, React or server
// imports here.

export const LAUNCH_CACHE = "launch-copies";

// What the page posts to the service worker as the member leaves the app.
export const REFRESH_COPY = "launch-copies:refresh";

const HOME = "/";

// Where the service worker notes the last screen it answered from a copy.
const SERVED = "/__launch-copy-served";

// The part of a Cache that launch copies use.
export type CopyStore = {
  match(key: string): Promise<Response | undefined>;
  put(key: string, response: Response): Promise<void>;
  delete(key: string): Promise<boolean>;
};

export function isLaunchPath(pathname: string) {
  return pathname === HOME;
}

// Keeps a page the server rendered for this member, and drops the copy when
// the server sent them somewhere else instead. Anything else (a server error,
// a response that isn't a page) leaves the existing copy alone.
async function keep(store: CopyStore, pathname: string, response: Response) {
  if (response.redirected) {
    await store.delete(pathname);
    return;
  }
  const isPage = response.headers.get("content-type")?.includes("text/html");
  if (response.ok && isPage) await store.put(pathname, response);
}

// Answers a launch of the home screen. With a copy: the copy, at once, while the
// network's answer replaces it for next time. Without one: the network.
export async function answerLaunch({
  store,
  pathname,
  network,
  keepAlive,
}: {
  store: CopyStore;
  pathname: string;
  network: () => Promise<Response>;
  // Holds the service worker open for work that outlives the response.
  keepAlive: (work: Promise<unknown>) => void;
}): Promise<Response> {
  const copy = await store.match(pathname);
  if (!copy) {
    // A note left by a launch whose page never read it must not mark this one.
    await store.delete(SERVED);
    const response = await network();
    keepAlive(keep(store, pathname, response.clone()).catch(() => undefined));
    return response;
  }
  keepAlive(
    network()
      .then((response) => keep(store, pathname, response))
      // Offline, or the save failed: the copy on screen is still the best there is.
      .catch(() => undefined),
  );
  await store.put(SERVED, Response.json({ pathname }));
  return copy;
}

// Whether this page load was answered from a copy: the service worker left a
// note saying so, and reading the note uses it up. No clocks involved, so a
// phone whose clock is off can't show an old screen and never catch up.
export async function servedFromCopy(store: CopyStore, pathname: string) {
  const note = await store.match(SERVED);
  if (!note) return false;
  await store.delete(SERVED);
  const served = (await note.json()) as { pathname: string };
  return served.pathname === pathname;
}

// As the member leaves the app: save the home screen as it stands now, so the
// next launch opens on what they last saw. Anything they changed since the
// app opened is then in the copy.
export async function refreshCopy({
  store,
  fetchPage,
}: {
  store: CopyStore;
  fetchPage: (pathname: string) => Promise<Response>;
}) {
  try {
    await keep(store, HOME, await fetchPage(HOME));
  } catch {
    // Offline: keep the copy there is.
  }
}
