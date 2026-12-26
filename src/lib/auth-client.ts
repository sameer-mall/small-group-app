import { passkeyClient } from "@better-auth/passkey/client";
import { createAuthClient } from "better-auth/react";
import { emailOTPClient, organizationClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  plugins: [emailOTPClient(), organizationClient(), passkeyClient()],
});

export const UNREACHABLE_MESSAGE = "Couldn't reach the server. Check your connection and try again.";
