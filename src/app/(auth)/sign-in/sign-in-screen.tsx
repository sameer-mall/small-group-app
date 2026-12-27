"use client";

import { useState } from "react";
import { useClientValue } from "@/components/use-client-value";
import { passkeyCopy, passkeySupported } from "@/lib/passkey-device";
import type { PasskeyMethod } from "@/lib/passkey-device";
import { SignInForm } from "./sign-in-form";
import { WelcomeBack } from "./welcome-back";
import { PageTitle } from "@/components/page";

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
  const welcome = hasPasskey && supported && !useEmail;

  return (
    <>
      <div className="text-center">
        <PageTitle>Small Group</PageTitle>
        <p className="text-muted-foreground mt-2">
          {welcome ? "Welcome back." : "Meals, prayer, and notes for our weekly small group."}
        </p>
      </div>
      {welcome ? (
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
      )}
    </>
  );
}
