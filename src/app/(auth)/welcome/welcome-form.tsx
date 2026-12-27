"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { authClient, UNREACHABLE_MESSAGE } from "@/lib/auth-client";

export function WelcomeForm({ next }: { next: string }) {
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function save(e: React.SubmitEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setPending(true);
    setError(null);
    try {
      const { error } = await authClient.updateUser({ name: trimmed });
      if (error) {
        setPending(false);
        setError("Couldn't save your name. Try again.");
        return;
      }
      router.push(next);
    } catch {
      setPending(false);
      setError(UNREACHABLE_MESSAGE);
    }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-3.5">
      <TextField
        id="name"
        label="Display name"
        required
        maxLength={60}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Sam Miller"
      />
      <Button type="submit" disabled={pending}>
        Continue
      </Button>
      {error && <p className="text-destructive text-center text-sm">{error}</p>}
    </form>
  );
}
