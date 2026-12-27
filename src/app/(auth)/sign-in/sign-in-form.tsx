"use client";

import { ChevronLeft } from "lucide-react";
import { PageHeader } from "@/components/page";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { useClientValue } from "@/components/use-client-value";
import { SignInHeader } from "./sign-in-header";
import { useSignIn } from "./use-sign-in";
import type { SignIn } from "./use-sign-in";

function CodeStep({ signIn }: { signIn: SignIn }) {
  const { email, otp, setOtp, pending, resent, error, verifyCode, resendCode, changeEmail } = signIn;
  return (
    <>
      <div className="flex h-10 items-center">
        <Button
          type="button"
          variant="quiet"
          size="icon"
          aria-label="Use a different email"
          onClick={changeEmail}
          disabled={pending}
        >
          <ChevronLeft />
        </Button>
      </div>
      <PageHeader title="Check your email" detail={`Code sent to ${email}`} />
      <form onSubmit={verifyCode} className="flex flex-col gap-3.5">
        <TextField
          id="otp"
          label="Sign-in code"
          required
          autoFocus
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
          className="h-16 text-center font-serif text-3xl font-semibold tracking-[0.2em]"
        />
        <Button type="submit" disabled={pending || otp.length !== 6}>
          Sign in
        </Button>
        <Button type="button" variant="quiet" onClick={resendCode} disabled={pending}>
          Send a new code
        </Button>
        {resent && <p className="text-muted-foreground text-center text-sm">New code sent.</p>}
        {error && <p className="text-destructive text-center text-sm">{error}</p>}
      </form>
    </>
  );
}

function EmailStep({ signIn, notice }: { signIn: SignIn; notice: string | null }) {
  const { email, pending, error, submitEmail, signInWithGoogle } = signIn;
  const scriptsReady = useClientValue(() => true, false);
  return (
    <>
      <SignInHeader line="Meals, prayer and notes for your group" />
      {notice && (
        <p role="status" className="bg-warning-surface border-warning-border rounded-chip border p-3 text-sm">
          {notice}
        </p>
      )}
      <form onSubmit={submitEmail} className="flex flex-col gap-3.5 pt-3">
        <TextField
          id="email"
          label="Email"
          aria-label="Email address"
          type="email"
          required
          autoComplete="username webauthn"
          defaultValue={email}
          placeholder="you@example.com"
        />
        <Button
          type="submit"
          disabled={pending || !scriptsReady}
          className={scriptsReady ? undefined : "disabled:opacity-100"}
        >
          Email me a code
        </Button>
      </form>
      <div className="text-muted-foreground -my-1.5 flex items-center gap-3 text-sm leading-[1.2]">
        <div className="bg-border h-px flex-1" />
        or
        <div className="bg-border h-px flex-1" />
      </div>
      <Button variant="quiet" onClick={signInWithGoogle}>
        Continue with Google
      </Button>
      {error && <p className="text-destructive text-center text-sm">{error}</p>}
    </>
  );
}

export function SignInForm({ next, notice = null }: { next: string; notice?: string | null }) {
  const signIn = useSignIn(next);
  return signIn.step === "code" ? (
    <CodeStep signIn={signIn} />
  ) : (
    <EmailStep signIn={signIn} notice={notice} />
  );
}
