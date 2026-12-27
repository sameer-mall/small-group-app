import { useEffect, useState } from "react";
import type { SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient, UNREACHABLE_MESSAGE } from "@/lib/auth-client";
import { conditionalMediationAvailable, noteJustSignedIn } from "@/lib/passkey-device";

const CODE_ERRORS: Record<string, string> = {
  INVALID_OTP: "That code doesn't match. Check the email and try again.",
  OTP_EXPIRED: "Codes expire after 5 minutes. Send a new one.",
  TOO_MANY_ATTEMPTS: "Too many tries. Send a new code.",
};

async function signedInFromAutofill(): Promise<boolean> {
  if (!(await conditionalMediationAvailable())) return false;
  try {
    const { error } = await authClient.signIn.passkey({ autoFill: true });
    return !error;
  } catch {
    return false;
  }
}

async function googleSignInError(next: string): Promise<string | null> {
  noteJustSignedIn();
  try {
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: next });
    return error ? "Couldn't sign in with Google. Try again." : null;
  } catch {
    return UNREACHABLE_MESSAGE;
  }
}

function usePasskeyAutofill(next: string) {
  const router = useRouter();
  useEffect(() => {
    const leaving = new AbortController();
    void signedInFromAutofill().then((signedIn) => {
      if (signedIn && !leaving.signal.aborted) router.push(next);
    });
    return () => leaving.abort();
  }, [next, router]);
}

export function useSignIn(next: string) {
  const router = useRouter();
  usePasskeyAutofill(next);
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [pending, setPending] = useState(false);
  const [resent, setResent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function clearMessages() {
    setError(null);
    setResent(false);
  }

  async function sendCode(address: string) {
    setPending(true);
    clearMessages();
    try {
      const { error } = await authClient.emailOtp.sendVerificationOtp({ email: address, type: "sign-in" });
      if (error) setError("Couldn't send the code. Check the address and try again.");
      else setOtp("");
      return !error;
    } catch {
      setError(UNREACHABLE_MESSAGE);
      return false;
    } finally {
      setPending(false);
    }
  }

  async function submitEmail(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const field = e.currentTarget.elements.namedItem("email");
    if (!(field instanceof HTMLInputElement)) return;
    setEmail(field.value);
    if (await sendCode(field.value)) setStep("code");
  }

  async function resendCode() {
    if (await sendCode(email)) setResent(true);
  }

  async function verifyCode(e: SubmitEvent) {
    e.preventDefault();
    setPending(true);
    clearMessages();
    try {
      const { data, error } = await authClient.signIn.emailOtp({ email, otp });
      if (error) {
        setPending(false);
        setError(CODE_ERRORS[error.code ?? ""] ?? "Couldn't sign you in. Try again.");
        return;
      }
      noteJustSignedIn();
      router.push(data.user.name.trim() ? next : `/welcome?next=${encodeURIComponent(next)}`);
    } catch {
      setPending(false);
      setError(UNREACHABLE_MESSAGE);
    }
  }

  async function signInWithGoogle() {
    setError(null);
    setError(await googleSignInError(next));
  }

  function changeEmail() {
    setStep("email");
    clearMessages();
  }

  return {
    step,
    email,
    otp,
    setOtp,
    pending,
    resent,
    error,
    submitEmail,
    resendCode,
    verifyCode,
    changeEmail,
    signInWithGoogle,
  };
}

export type SignIn = ReturnType<typeof useSignIn>;
