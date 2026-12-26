"use client";

import { useState } from "react";
import { UserRoundIcon } from "lucide-react";
import { largeGooglePhoto } from "@/lib/google-photo";
import { cn, initials } from "@/lib/utils";

function Fallback({ label }: { label: string }) {
  return label === "?" ? <UserRoundIcon className="size-1/2" aria-hidden /> : label;
}

export function Avatar({
  name,
  image,
  className,
}: {
  name: string;
  image: string | null;
  className?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const showImage = image !== null && failed !== image;

  return (
    <div
      className={cn(
        "bg-avatar text-avatar-foreground flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-bold",
        className,
      )}
    >
      {showImage ? (
        <img
          src={largeGooglePhoto(image)}
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          className="size-full object-cover"
          onError={() => setFailed(image)}
        />
      ) : (
        <Fallback label={initials(name)} />
      )}
    </div>
  );
}
