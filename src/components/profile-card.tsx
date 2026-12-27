"use client";

import { useActionState, useState } from "react";
import { AvatarPicker } from "@/components/avatar-picker";
import { submitTo } from "@/components/submit-form";
import { BottomSheet } from "@/components/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { updateDisplayNameAction } from "@/app/(app)/group/actions";
import type { ActionState } from "@/app/(app)/group/actions";

const initialState: ActionState = { error: null, success: false };

export function ProfileCard({
  name,
  email,
  image,
  enabled,
}: {
  name: string;
  email: string;
  image: string | null;
  enabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(updateDisplayNameAction, initialState);

  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    if (state.success) setOpen(false);
  }

  return (
    <div className="bg-card rounded-card shadow-card flex flex-col overflow-hidden">
      <AvatarPicker name={name} image={image} enabled={enabled} layout="card">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-muted-foreground text-sm font-semibold">You</p>
            <p className="text-strong truncate font-serif text-xl font-semibold">{name}</p>
            <p className="text-muted-foreground truncate text-xs">{email}</p>
          </div>
          <Button type="button" variant="quiet" size="small" onClick={() => setOpen(true)}>
            Edit name
          </Button>
        </div>
      </AvatarPicker>

      <Dialog open={open} onOpenChange={setOpen}>
        <BottomSheet
          title="Edit your name"
          description="This is how your name shows on meal claims, prayers, and the member list."
        >
          <form onSubmit={submitTo(formAction)} className="flex flex-col gap-4">
            <input
              name="name"
              defaultValue={name}
              placeholder="Sam Miller"
              required
              maxLength={60}
              autoComplete="name"
              enterKeyHint="done"
              className="bg-card border-border focus:border-primary rounded-input min-h-tap w-full border-[1.5px] px-4 py-3.5 text-[16px] outline-none"
            />
            {state.error && <p className="text-destructive text-xs">{state.error}</p>}
            <Button type="submit">
              Save
            </Button>
          </form>
        </BottomSheet>
      </Dialog>
    </div>
  );
}
