"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Avatar } from "@/components/avatar";
import { CropDialog } from "@/components/crop-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ActionState } from "@/app/(app)/group/actions";
import { removeAvatarAction, updateAvatarAction } from "@/app/(app)/settings/actions";

const initialState: ActionState = { error: null, success: false };

const MAX_PICK_BYTES = 20 * 1024 * 1024;

type Layout = "inline" | "card" | "page";

const BUTTON_ROW: Record<Layout, string> = {
  inline: "flex-wrap",
  card: "[&>*]:flex-1",
  page: "justify-center",
};

function PhotoButtons({
  layout,
  hasPhoto,
  busy,
  onPickPhoto,
  onRemove,
}: {
  layout: Layout;
  hasPhoto: boolean;
  busy: boolean;
  onPickPhoto: () => void;
  onRemove: () => void;
}) {
  return (
    <div className={cn("flex gap-2", BUTTON_ROW[layout])}>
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
  layout?: Layout;
  hint?: string;
  children?: ReactNode;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [saveState, save, saving] = useActionState(updateAvatarAction, initialState);
  const [removeState, remove, removing] = useActionState(removeAvatarAction, initialState);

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
      layout={layout}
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

  if (layout !== "inline") {
    const page = layout === "page";
    return (
      <>
        <Avatar
          name={name}
          image={image}
          className={cn(
            "w-full rounded-none text-4xl",
            image || page ? "h-[300px]" : "h-44",
            busy && "opacity-50",
          )}
        />
        <div
          className={cn(
            "relative isolate -mt-8 flex flex-col overflow-hidden before:absolute before:top-0 before:left-1/2 before:-z-10 before:size-[948px] before:-translate-x-1/2 before:rounded-full before:bg-card before:content-['']",
            page ? "gap-6 px-5 pt-12 before:bg-background" : "gap-3.5 px-5 pt-[42px] pb-5",
          )}
        >
          {children}
          <div className="flex flex-col gap-2">
            {buttons}
            {hint && <p className="text-muted-foreground text-center text-xs">{hint}</p>}
            {error && <p className={cn("text-destructive text-xs", page && "text-center")}>{error}</p>}
          </div>
        </div>
        {hidden}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <Avatar name={name} image={image} className={cn("size-16 text-lg", busy && "opacity-50")} />
        {buttons}
      </div>
      {error && <p className="text-destructive text-xs">{error}</p>}
      {hidden}
    </div>
  );
}
