"use client";

import { useActionState, useState } from "react";
import { Avatar } from "@/components/avatar";
import { AvatarPicker } from "@/components/avatar-picker";
import { BottomSheet } from "@/components/bottom-sheet";
import { ListButton } from "@/components/list-card";
import { orUnreachable } from "@/components/or-unreachable";
import { submitTo } from "@/components/submit-form";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { updateDisplayNameAction } from "@/app/(app)/group/actions";
import type { ActionState } from "@/app/(app)/group/actions";

const initialState: ActionState = { error: null, success: false };

function NameForm({ name, onDone }: { name: string; onDone: () => void }) {
  const [state, formAction, pending] = useActionState(async (prev: ActionState, formData: FormData) => {
    const next = await orUnreachable(updateDisplayNameAction)(prev, formData);
    if (next.success) onDone();
    return next;
  }, initialState);

  return (
    <form onSubmit={submitTo(formAction)} className="flex flex-col gap-5">
      <label className="flex flex-col gap-1.5">
        <span className="text-strong text-sm font-semibold">Name</span>
        <input
          name="name"
          defaultValue={name}
          placeholder="Sam Miller"
          required
          maxLength={60}
          autoComplete="name"
          enterKeyHint="done"
          className="bg-card border-border focus:border-primary rounded-input min-h-tap w-full border-[1.5px] px-4 py-3.5 text-base outline-none"
        />
      </label>
      {state.error && <p className="text-destructive text-sm">{state.error}</p>}
      <Button type="submit" disabled={pending}>
        Save
      </Button>
    </form>
  );
}

export function ProfileRow({
  name,
  email,
  image,
  photosEnabled,
}: {
  name: string;
  email: string;
  image: string | null;
  photosEnabled: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <ListButton
        title={name}
        detail={email}
        serif
        leading={
          <>
            <span className="sr-only">Edit profile</span>
            <span aria-hidden className="shrink-0 py-2">
              <Avatar name={name} image={image} className="size-15 text-xl" />
            </span>
          </>
        }
        onClick={() => setOpen(true)}
      />
      <Dialog open={open} onOpenChange={setOpen}>
        <BottomSheet title="Edit profile" description="Everyone in your group can see this." focusSheet>
          <AvatarPicker name={name} image={image} enabled={photosEnabled} />
          <NameForm name={name} onDone={() => setOpen(false)} />
        </BottomSheet>
      </Dialog>
    </>
  );
}
