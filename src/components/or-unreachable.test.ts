import { describe, expect, it } from "vitest";
import { orUnreachable } from "@/components/or-unreachable";
import { UNREACHABLE_MESSAGE } from "@/lib/auth-client";

describe("orUnreachable", () => {
  it("passes the arguments and the server's answer through", async () => {
    const refuse = (item: string) => Promise.resolve({ error: `no ${item}`, success: false });
    expect(await orUnreachable(refuse)("chips")).toEqual({ error: "no chips", success: false });
  });

  it("turns a failed request into an inline message", async () => {
    const offline = () => Promise.reject(new TypeError("Failed to fetch"));
    expect(await orUnreachable(offline)()).toEqual({ error: UNREACHABLE_MESSAGE, success: false });
  });

  it("lets redirects and server errors through", async () => {
    const redirect = Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;push;/;307;" });
    await expect(orUnreachable(() => Promise.reject(redirect))()).rejects.toBe(redirect);
  });
});
