"use client";

import { useState } from "react";
import { useClientValue } from "@/components/use-client-value";
import { passkeyCopy, passkeySupported } from "@/lib/passkey-device";
import type { PasskeyMethod } from "@/lib/passkey-device";
import { SignInForm } from "./sign-in-form";
import { WelcomeBack } from "./welcome-back";

export function SignInScreen({
  next,
  method,
  hasPasskey,
}: {
  next: string;
  method: PasskeyMethod;
  hasPasskey: boolean;
}) {
  const supported = useClientValue(passkeySupported, true);
  const [useEmail, setUseEmail] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  return hasPasskey && supported && !useEmail ? (
    <WelcomeBack
      next={next}
      method={method}
      onUseEmail={() => setUseEmail(true)}
      onRemoved={() => {
        setNotice(passkeyCopy(method).removedNotice);
        setUseEmail(true);
      }}
    />
  ) : (
    <SignInForm next={next} notice={notice} />
  );
}
