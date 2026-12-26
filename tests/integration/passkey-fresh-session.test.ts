import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { auth, passkeyChecks } from "@/lib/auth";

async function signedInHeaders(email: string): Promise<{ headers: Headers; sessionId: string }> {
  const ctx = await auth.$context;
  const user = await ctx.internalAdapter.createUser({ email, name: "", emailVerified: true });
  const session = await ctx.internalAdapter.createSession(user.id);
  const signature = createHmac("sha256", ctx.secret).update(session.token).digest("base64");
  const value = encodeURIComponent(`${session.token}.${signature}`);
  return {
    headers: new Headers({ cookie: `${ctx.authCookies.sessionToken.name}=${value}` }),
    sessionId: session.id,
  };
}

describe("turning on a passkey from an old session", () => {
  it("still gets registration options two days after signing in", async () => {
    const { headers, sessionId } = await signedInHeaders(`fresh-${crypto.randomUUID()}@example.com`);
    await db.execute(
      sql`update "session" set created_at = now() - interval '2 days' where id = ${sessionId}`,
    );
    const options = await auth.api.generatePasskeyRegistrationOptions({ headers });
    expect(options.challenge).toEqual(expect.any(String));
  });
});

describe("the plugin's list, rename, and delete endpoints", () => {
  it.each([
    ["GET", "/passkey/list-user-passkeys"],
    ["POST", "/passkey/update-passkey"],
    ["POST", "/passkey/delete-passkey"],
  ])("%s %s is not found", async (method, path) => {
    const { headers } = await signedInHeaders(`paths-${crypto.randomUUID()}@example.com`);
    headers.set("content-type", "application/json");
    const body = method === "POST" ? "{}" : undefined;
    const res = await auth.handler(new Request(`http://localhost:3000/api/auth${path}`, { method, headers, body }));
    expect(res.status).toBe(404);
  });
});

describe("passkey user verification", () => {
  it("refuses a registration made without Face ID, a fingerprint, or the PIN", async () => {
    await expect(
      passkeyChecks.registration({
        isSignedIn: () => Promise.resolve(true),
        verification: { registrationInfo: { userVerified: false } },
      }),
    ).rejects.toThrow("User verification is required.");
  });

  it("refuses a sign-in made without it", async () => {
    await expect(
      passkeyChecks.authentication({ verification: { authenticationInfo: { userVerified: false } } }),
    ).rejects.toThrow("User verification is required.");
  });

  it("lets a verified sign-in through", async () => {
    await expect(
      passkeyChecks.authentication({ verification: { authenticationInfo: { userVerified: true } } }),
    ).resolves.toBeUndefined();
  });
});
