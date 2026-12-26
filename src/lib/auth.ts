import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { passkey } from "@better-auth/passkey";
import { emailOTP, organization } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { sendAuthEmail } from "@/lib/auth-email";
import { env } from "@/lib/env";
import { largeGooglePhoto } from "@/lib/google-photo";
import { isRecord } from "@/lib/is-record";
import { passkeyRpID } from "@/lib/passkey-rp";
import { PASSKEY_COOKIE, passkeyIdForCredential } from "@/lib/passkeys";
import { LATEST_RELEASE_ID } from "@/lib/whats-new";

const isPreview = env.VERCEL_ENV === "preview";
const previewHost = env.VERCEL_BRANCH_URL ?? env.VERCEL_URL;

export const authBaseURL =
  isPreview && previewHost ? `https://${previewHost}` : env.BETTER_AUTH_URL;

const passkeyCookieOptions = {
  httpOnly: true,
  secure: (authBaseURL ?? "").startsWith("https://"),
  sameSite: "lax",
  path: "/",
  maxAge: 60 * 60 * 24 * 400,
} as const;

export const passkeyChecks = {
  registration: async ({
    isSignedIn,
    verification,
  }: {
    isSignedIn: () => Promise<boolean>;
    verification: { registrationInfo?: { userVerified: boolean } };
  }) => {
    if (!verification.registrationInfo?.userVerified) {
      throw new APIError("BAD_REQUEST", { message: "User verification is required." });
    }
    if (!(await isSignedIn())) {
      throw new APIError("UNAUTHORIZED", { message: "Sign in to turn this on." });
    }
  },
  authentication: ({ verification }: { verification: { authenticationInfo: { userVerified: boolean } } }) =>
    verification.authenticationInfo.userVerified
      ? Promise.resolve()
      : Promise.reject(new APIError("UNAUTHORIZED", { message: "User verification is required." })),
};

async function passkeyIdFromResult(path: string, body: unknown, returned: unknown): Promise<string | null> {
  if (!isRecord(returned)) return null;
  if (path === "/passkey/verify-registration") {
    return typeof returned.credentialID === "string" && typeof returned.id === "string" ? returned.id : null;
  }
  if (path !== "/passkey/verify-authentication" || !returned.session) return null;
  const response = isRecord(body) ? body.response : null;
  const { user } = returned;
  if (!isRecord(response) || response.authenticatorAttachment !== "platform") return null;
  if (typeof response.id !== "string" || !isRecord(user) || typeof user.id !== "string") return null;
  return passkeyIdForCredential(user.id, response.id);
}

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  baseURL: authBaseURL,
  trustedOrigins: isPreview ? ["https://*.vercel.app"] : undefined,
  secret: env.BETTER_AUTH_SECRET,
  disabledPaths: ["/passkey/list-user-passkeys", "/passkey/update-passkey", "/passkey/delete-passkey"],
  user: {
    additionalFields: {
      whatsNewSeen: {
        type: "number",
        required: true,
        input: false,
        defaultValue: 0,
      },
    },
  },
  hooks: {
    before: createAuthMiddleware((ctx) => {
      const body: unknown = ctx.body;
      return ctx.path === "/update-user" && isRecord(body) && "image" in body
        ? Promise.reject(new APIError("BAD_REQUEST", { message: "Photos are changed from Settings." }))
        : Promise.resolve();
    }),
    after: createAuthMiddleware(async (ctx) => {
      const id = await passkeyIdFromResult(ctx.path, ctx.body, ctx.context.returned);
      if (id) ctx.setCookie(PASSKEY_COOKIE, id, passkeyCookieOptions);
    }),
  },
  databaseHooks: {
    user: {
      create: {
        before: (newUser) => Promise.resolve({ data: { ...newUser, whatsNewSeen: LATEST_RELEASE_ID } }),
      },
    },
  },
  socialProviders: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: env.GOOGLE_CLIENT_SECRET ?? "",
      mapProfileToUser: (profile) => ({ image: largeGooglePhoto(profile.picture) }),
    },
  },
  plugins: [
    organization({
      creatorRole: "admin",
      allowUserToCreateOrganization: true,
    }),
    emailOTP({
      otpLength: 6,
      expiresIn: 300,
      storeOTP: "hashed",
      rateLimit: { window: 60, max: 10 },
      sendVerificationOTP: async ({ email, otp }) => {
        await sendAuthEmail({ to: email, otp });
      },
    }),
    passkey({
      rpID: passkeyRpID(authBaseURL ?? "http://localhost:3000", env.PASSKEY_RP_ID),
      rpName: "Small Group",
      origin: authBaseURL ? new URL(authBaseURL).origin : undefined,
      authenticatorSelection: { residentKey: "required", userVerification: "required" },
      registration: {
        requireSession: false,
        afterVerification: ({ ctx, verification }) =>
          passkeyChecks.registration({
            isSignedIn: async () => Boolean(await getSessionFromCtx(ctx)),
            verification,
          }),
      },
      authentication: { afterVerification: passkeyChecks.authentication },
    }),
    nextCookies(),
  ],
});
