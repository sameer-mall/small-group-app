"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient, UNREACHABLE_MESSAGE } from "@/lib/auth-client";
import { forgetUser } from "@/lib/problem-report";
import { Button } from "@/components/ui/button";
import { stopNotifyingThisDevice } from "@/components/use-push-notifications";

export function SignOutButton() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function handleSignOut() {
    setError(null);
    if ("caches" in window) {
      try {
        await Promise.all((await caches.keys()).map((key) => caches.delete(key)));
      } catch {
      }
    }
    await stopNotifyingThisDevice().catch(() => undefined);
    try {
      const { error } = await authClient.signOut();
      if (error) {
        setError("Couldn't sign you out. Try again.");
        return;
      }
    } catch {
      setError(UNREACHABLE_MESSAGE);
      return;
    }
    forgetUser();
    router.push("/sign-in");
    router.refresh();
  }

  return (
    <div className="flex w-full flex-col gap-2.5 text-center">
      <Button type="button" variant="quiet" onClick={handleSignOut}>
        Sign out
      </Button>
      {error && <p className="text-destructive text-sm">{error}</p>}
    </div>
  );
}
