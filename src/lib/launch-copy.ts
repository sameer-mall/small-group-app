import { isRecord } from "./is-record";

export const LAUNCH_CACHE = "launch-copies";

export const REFRESH_COPY = "launch-copies:refresh";

const HOME = "/";

const SERVED = "/__launch-copy-served";

export interface CopyStore {
  match(key: string): Promise<Response | undefined>;
  put(key: string, response: Response): Promise<void>;
  delete(key: string): Promise<boolean>;
}

export function isLaunchPath(pathname: string) {
  return pathname === HOME;
}

async function keep(store: CopyStore, pathname: string, response: Response) {
  if (response.redirected) {
    await store.delete(pathname);
    return;
  }
  const isPage = response.headers.get("content-type")?.includes("text/html");
  if (response.ok && isPage) await store.put(pathname, response);
}

export async function answerLaunch({
  store,
  pathname,
  network,
  keepAlive,
}: {
  store: CopyStore;
  pathname: string;
  network: () => Promise<Response>;
  keepAlive: (work: Promise<unknown>) => void;
}): Promise<Response> {
  const copy = await store.match(pathname);
  if (!copy) {
    await store.delete(SERVED);
    const response = await network();
    keepAlive(keep(store, pathname, response.clone()).catch(() => undefined));
    return response;
  }
  keepAlive(
    network()
      .then((response) => keep(store, pathname, response))
      .catch(() => undefined),
  );
  await store.put(SERVED, Response.json({ pathname }));
  return copy;
}

export async function servedFromCopy(store: CopyStore, pathname: string) {
  const note = await store.match(SERVED);
  if (!note) return false;
  await store.delete(SERVED);
  const served: unknown = await note.json();
  return isRecord(served) && served.pathname === pathname;
}

export async function refreshCopy({
  store,
  fetchPage,
}: {
  store: CopyStore;
  fetchPage: (pathname: string) => Promise<Response>;
}) {
  try {
    await keep(store, HOME, await fetchPage(HOME));
  } catch {}
}
