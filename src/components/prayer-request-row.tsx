import type { ReactNode } from "react";
import { Avatar } from "@/components/avatar";
import type { WallRequest } from "@/lib/prayers";
import { cn } from "@/lib/utils";

export function PrayerRequestRow({
  request,
  time,
  clamped = false,
  children,
}: {
  request: Pick<WallRequest, "name" | "image" | "body" | "isMine">;
  time?: string;
  clamped?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <Avatar name={request.name} image={request.image} className="size-9" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex justify-between gap-2 text-sm leading-[1.35]">
          <span className="min-w-0 font-semibold break-words">{request.isMine ? "You" : request.name}</span>
          {time && <span className="text-muted-foreground shrink-0">{time}</span>}
        </div>
        <p
          className={cn(
            "font-serif text-base leading-normal break-words whitespace-pre-line",
            clamped && "line-clamp-3",
          )}
        >
          {request.body}
        </p>
        {children}
      </div>
    </div>
  );
}
