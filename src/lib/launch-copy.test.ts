import { describe, expect, it } from "vitest";
import {
  answerLaunch,
  isLaunchPath,
  refreshCopy,
  servedFromCopy,
  type CopyStore,
} from "./launch-copy";

// A Cache, as far as launch copies use one.
function memoryStore(entries: Record<string, Response> = {}) {
  const map = new Map(Object.entries(entries));
  const store: CopyStore = {
    match: async (key) => map.get(key)?.clone(),
    put: async (key, response) => {
      map.set(key, response);
    },
    delete: async (key) => map.delete(key),
  };
  return { store, map };
}

function page(body: string, init: ResponseInit = {}) {
  return new Response(body, { headers: { "content-type": "text/html; charset=utf-8" }, ...init });
}

// What fetch() hands back after following a redirect, to /sign-in say.
function redirected(body: string) {
  const response = page(body);
  Object.defineProperty(response, "redirected", { value: true });
  return response;
}

// Collects the work a service worker would keep itself alive for.
function background() {
  const work: Promise<unknown>[] = [];
  return { keepAlive: (promise: Promise<unknown>) => void work.push(promise), settled: () => Promise.all(work) };
}

async function saved(map: Map<string, Response>, key: string) {
  return map.get(key)?.clone().text();
}

describe("isLaunchPath", () => {
  it("covers the home screen, where the installed app opens", () => {
    expect(isLaunchPath("/")).toBe(true);
  });

  // A copy can show a button for something that has since changed: an Approve
  // for a request already approved, a Claim for a dish already taken.
  it("leaves screens with actions on what they show to the network", () => {
    for (const path of ["/group", "/prayers", "/recipes", "/settings", "/meetings/abc"]) {
      expect(isLaunchPath(path), path).toBe(false);
    }
  });

  it("leaves the signed-out screens to the network", () => {
    for (const path of ["/sign-in", "/welcome", "/open"]) {
      expect(isLaunchPath(path), path).toBe(false);
    }
  });
});

describe("answerLaunch", () => {
  it("with no saved copy, answers from the network and saves the page for next time", async () => {
    const { store, map } = memoryStore();
    const { keepAlive, settled } = background();

    const response = await answerLaunch({ store, pathname: "/", network: async () => page("fresh"), keepAlive });

    expect(await response.text()).toBe("fresh");
    await settled();
    expect(await saved(map, "/")).toBe("fresh");
  });

  it("with a saved copy, answers with it without waiting for the network", async () => {
    const { store } = memoryStore({ "/": page("last time") });
    const { keepAlive } = background();
    const never = new Promise<Response>(() => {});

    const response = await answerLaunch({ store, pathname: "/", network: () => never, keepAlive });

    expect(await response.text()).toBe("last time");
  });

  it("saves the newer page behind a served copy", async () => {
    const { store, map } = memoryStore({ "/": page("last time") });
    const { keepAlive, settled } = background();

    await answerLaunch({ store, pathname: "/", network: async () => page("fresh"), keepAlive });
    await settled();

    expect(await saved(map, "/")).toBe("fresh");
  });

  it("forgets the copy when the network sends the member elsewhere", async () => {
    const { store, map } = memoryStore({ "/": page("last time") });
    const { keepAlive, settled } = background();

    await answerLaunch({ store, pathname: "/", network: async () => redirected("sign in"), keepAlive });
    await settled();

    expect(map.has("/")).toBe(false);
  });

  it("keeps the copy when the server fails", async () => {
    const { store, map } = memoryStore({ "/": page("last time") });
    const { keepAlive, settled } = background();

    await answerLaunch({ store, pathname: "/", network: async () => page("error", { status: 500 }), keepAlive });
    await settled();

    expect(await saved(map, "/")).toBe("last time");
  });

  it("still answers with the copy when the network is down", async () => {
    const { store, map } = memoryStore({ "/": page("last time") });
    const { keepAlive, settled } = background();

    const response = await answerLaunch({
      store,
      pathname: "/",
      network: async () => {
        throw new TypeError("Load failed");
      },
      keepAlive,
    });

    expect(await response.text()).toBe("last time");
    await expect(settled()).resolves.toBeDefined();
    expect(await saved(map, "/")).toBe("last time");
  });

  it("fails like the network when there is no copy and the network is down", async () => {
    const { store } = memoryStore();
    const { keepAlive } = background();

    await expect(
      answerLaunch({
        store,
        pathname: "/",
        network: async () => {
          throw new TypeError("Load failed");
        },
        keepAlive,
      }),
    ).rejects.toThrow("Load failed");
  });

  it("never saves a response that is not a page", async () => {
    const { store, map } = memoryStore();
    const { keepAlive, settled } = background();

    await answerLaunch({
      store,
      pathname: "/",
      network: async () => new Response("1:{}", { headers: { "content-type": "text/x-component" } }),
      keepAlive,
    });
    await settled();

    expect(map.has("/")).toBe(false);
  });
});

describe("servedFromCopy", () => {
  it("is true for the page load a copy just answered", async () => {
    const { store } = memoryStore({ "/": page("last time") });
    const { keepAlive } = background();

    await answerLaunch({ store, pathname: "/", network: async () => page("fresh"), keepAlive });

    expect(await servedFromCopy(store, "/")).toBe(true);
  });

  it("is false when the network answered", async () => {
    const { store } = memoryStore();
    const { keepAlive } = background();

    await answerLaunch({ store, pathname: "/", network: async () => page("fresh"), keepAlive });

    expect(await servedFromCopy(store, "/")).toBe(false);
  });

  it("is true once: a later page load the service worker left alone is not a copy", async () => {
    const { store } = memoryStore({ "/": page("last time") });
    const { keepAlive } = background();

    await answerLaunch({ store, pathname: "/", network: async () => page("fresh"), keepAlive });
    await servedFromCopy(store, "/");

    expect(await servedFromCopy(store, "/")).toBe(false);
  });

  it("is false on a different screen from the one a copy answered", async () => {
    const { store } = memoryStore({ "/": page("last time") });
    const { keepAlive } = background();

    await answerLaunch({ store, pathname: "/", network: async () => page("fresh"), keepAlive });

    expect(await servedFromCopy(store, "/group")).toBe(false);
  });

  it("is false after the network answers a launch whose copy was never claimed", async () => {
    const { store, map } = memoryStore({ "/": page("last time") });
    const { keepAlive, settled } = background();

    // Answered from the copy, but the page closed before it could ask.
    await answerLaunch({ store, pathname: "/", network: async () => redirected("sign in"), keepAlive });
    await settled();
    expect(map.has("/")).toBe(false);
    await answerLaunch({ store, pathname: "/", network: async () => page("fresh"), keepAlive });

    expect(await servedFromCopy(store, "/")).toBe(false);
  });
});

describe("refreshCopy", () => {
  it("saves the home screen as it stands", async () => {
    const { store, map } = memoryStore({ "/": page("last time") });

    await refreshCopy({ store, fetchPage: async () => page("home now") });

    expect(await saved(map, "/")).toBe("home now");
  });

  it("asks for the home screen", async () => {
    const { store } = memoryStore();
    const asked: string[] = [];

    await refreshCopy({
      store,
      fetchPage: async (pathname) => {
        asked.push(pathname);
        return page("home now");
      },
    });

    expect(asked).toEqual(["/"]);
  });

  it("forgets a copy the member is no longer allowed to see", async () => {
    const { store, map } = memoryStore({ "/": page("last time") });

    await refreshCopy({ store, fetchPage: async () => redirected("sign in") });

    expect(map.has("/")).toBe(false);
  });

  it("keeps the copy when the home screen can't be fetched", async () => {
    const { store, map } = memoryStore({ "/": page("last time") });

    await refreshCopy({
      store,
      fetchPage: async () => {
        throw new TypeError("Load failed");
      },
    });

    expect(await saved(map, "/")).toBe("last time");
  });
});
