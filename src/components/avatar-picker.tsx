"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Avatar } from "@/components/avatar";
import { CropDialog } from "@/components/crop-dialog";
import { orUnreachable } from "@/components/or-unreachable";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ActionState } from "@/app/(app)/group/actions";
import { removeAvatarAction, updateAvatarAction } from "@/app/(app)/settings/actions";

const initialState: ActionState = { error: null, success: false };

const MAX_PICK_BYTES = 20 * 1024 * 1024;

function PhotoButtons({
  centered,
  hasPhoto,
  busy,
  onPickPhoto,
  onRemove,
}: {
  centered: boolean;
  hasPhoto: boolean;
  busy: boolean;
  onPickPhoto: () => void;
  onRemove: () => void;
}) {
  return (
    <div className={cn("flex flex-wrap gap-2.5", centered && "justify-center")}>
      <Button type="button" variant="quiet" size="small" disabled={busy} onClick={onPickPhoto}>
        {hasPhoto ? "Change photo" : "Add a photo"}
      </Button>
      {hasPhoto && (
        <Button type="button" variant="danger" size="small" disabled={busy} onClick={onRemove}>
          Remove photo
        </Button>
      )}
    </div>
  );
}

export function AvatarPicker({
  name,
  image,
  enabled,
  layout = "inline",
  hint,
  children,
}: {
  name: string;
  image: string | null;
  enabled: boolean;
  layout?: "inline" | "page";
  hint?: string;
  children?: ReactNode;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [saveState, save, saving] = useActionState(orUnreachable(updateAvatarAction), initialState);
  const [removeState, remove, removing] = useActionState(orUnreachable(removeAvatarAction), initialState);

  const [seen, setSeen] = useState({ save: saveState, remove: removeState });
  if (seen.save !== saveState || seen.remove !== removeState) {
    setSeen({ save: saveState, remove: removeState });
    setLocalError(null);
  }
  const error = localError ?? saveState.error ?? removeState.error;
  const busy = saving || removing;

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    if (picked.size > MAX_PICK_BYTES) {
      setLocalError("That photo is too large. Pick one under 20 MB.");
      return;
    }
    setLocalError(null);
    setSrc(URL.createObjectURL(picked));
  }

  function closeCropper() {
    if (src) URL.revokeObjectURL(src);
    setSrc(null);
  }

  function onCrop(photo: Blob) {
    closeCropper();
    const formData = new FormData();
    formData.append("photo", photo, "avatar.jpg");
    startTransition(() => save(formData));
  }

  function onUnreadable() {
    closeCropper();
    setLocalError("That photo couldn't be read. Try a JPEG or PNG.");
  }

  const buttons = enabled && (
    <PhotoButtons
      centered={layout === "page"}
      hasPhoto={Boolean(image)}
      busy={busy}
      onPickPhoto={() => inputRef.current?.click()}
      onRemove={() => startTransition(() => remove(new FormData()))}
    />
  );

  const hidden = (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="Choose a photo"
        onChange={onPick}
      />
      <CropDialog src={src} onCancel={closeCropper} onCrop={onCrop} onUnreadable={onUnreadable} />
    </>
  );

  if (layout === "page") {
    return (
      <>
        <Avatar
          name={name}
          image={image}
          className={cn("h-[300px] w-full rounded-none text-3xl", busy && "opacity-50")}
        />
        <div className="before:bg-background relative isolate -mt-8 flex flex-col gap-6 overflow-hidden px-5 pt-12 before:absolute before:top-0 before:left-1/2 before:-z-10 before:size-[948px] before:-translate-x-1/2 before:rounded-full before:content-['']">
          {children}
          <div className="flex flex-col gap-2">
            {buttons}
            {hint && <p className="text-muted-foreground text-center text-xs">{hint}</p>}
            {error && <p className="text-destructive text-center text-sm">{error}</p>}
          </div>
        </div>
        {hidden}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <Avatar name={name} image={image} className={cn("size-15 text-xl", busy && "opacity-50")} />
        {buttons}
      </div>
      {hint && <p className="text-muted-foreground text-sm">{hint}</p>}
      {error && <p className="text-destructive text-sm">{error}</p>}
      {hidden}
    </div>
  );
}
