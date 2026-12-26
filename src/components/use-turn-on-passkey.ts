import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient, UNREACHABLE_MESSAGE } from "@/lib/auth-client";
import { passkeyCopy, passkeyErrorKind } from "@/lib/passkey-device";
import type { PasskeyMethod } from "@/lib/passkey-device";

export function useTurnOnPasskey(method: PasskeyMethod) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function turnOn(): Promise<"added" | "already" | "cancelled" | "failed"> {
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      const { data, error } = await authClient.passkey.addPasskey({
        name: method.deviceName,
        authenticatorAttachment: "platform",
      });
      if (data) {
        router.refresh();
        return "added";
      }
      const kind = passkeyErrorKind(error);
      if (kind === "cancelled") return "cancelled";
      if (kind === "already") {
        setNotice(passkeyCopy(method).alreadyOn);
        return "already";
      }
      setError(passkeyCopy(method).turnOnFailed);
      return "failed";
    } catch {
      setError(UNREACHABLE_MESSAGE);
      return "failed";
    } finally {
      setPending(false);
    }
  }

  return { turnOn, pending, error, notice };
}
