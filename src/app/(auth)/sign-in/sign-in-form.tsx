"use client";

import { Button } from "@/components/ui/button";
import { useSignIn } from "./use-sign-in";
import type { SignIn } from "./use-sign-in";

const inputClass =
  "bg-card border-border focus:border-primary rounded-input min-h-tap w-full border-[1.5px] px-4 py-3.5 text-[16px] outline-none";

function CodeStep({ signIn }: { signIn: SignIn }) {
  const { email, otp, setOtp, pending, resent, error, verifyCode, resendCode, changeEmail } = signIn;
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <form onSubmit={verifyCode} className="flex flex-col gap-3">
        <div className="mb-1 text-center">
          <h2 className="font-serif text-xl font-semibold">Check your email</h2>
          <p className="text-muted-foreground mt-2 text-sm">
            We sent a 6-digit code to <span className="text-strong font-medium">{email}</span>.
            It expires in 5 minutes.
          </p>
        </div>
        <label className="text-strong text-sm font-medium" htmlFor="otp">
          Sign-in code
        </label>
        <input
          id="otp"
          required
          autoFocus
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          className={`${inputClass} text-center font-semibold tracking-[0.4em] tabular-nums`}
        />
        <Button type="submit" disabled={pending || otp.length !== 6}>
          Sign in
        </Button>
      </form>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="quiet"
          size="small"
          onClick={resendCode}
          disabled={pending}
          className="flex-1"
        >
          Send a new code
        </Button>
        <Button
          type="button"
          variant="quiet"
          size="small"
          onClick={changeEmail}
          disabled={pending}
          className="flex-1"
        >
          Use a different email
        </Button>
      </div>
      {resent && <p className="text-muted-foreground text-center text-sm">New code sent.</p>}
      {error && <p className="text-destructive text-center text-sm">{error}</p>}
    </div>
  );
}

function EmailStep({ signIn, notice }: { signIn: SignIn; notice: string | null }) {
  const { email, setEmail, pending, error, submitEmail, signInWithGoogle } = signIn;
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
      {notice && (
        <p role="status" className="bg-warning-surface border-warning-border text-strong rounded-chip border p-3 text-sm">
          {notice}
        </p>
      )}
      <form onSubmit={submitEmail} className="flex flex-col gap-3">
        <label className="text-strong text-sm font-medium" htmlFor="email">
          Email address
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="username webauthn"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className={inputClass}
        />
        <Button type="submit" disabled={pending}>
          Email me a code
        </Button>
        <p className="text-muted-foreground text-center text-xs">
          No password needed. We&apos;ll email you a 6-digit code.
        </p>
      </form>
      <div className="text-muted-foreground flex items-center gap-3 text-xs">
        <div className="bg-divider h-px flex-1" /> or <div className="bg-divider h-px flex-1" />
      </div>
      <Button variant="quiet" onClick={signInWithGoogle}>
        Continue with Google
      </Button>
      {error && <p className="text-destructive text-center text-sm">{error}</p>}
    </div>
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
