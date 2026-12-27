import { Check } from "lucide-react";
import { ListCard } from "@/components/list-card";
import { PrayerRequestRow } from "@/components/prayer-request-row";
import type { WallRequest } from "@/lib/prayers";
import { timeAgo } from "@/lib/time-ago";

export function PrayerWallFeed({
  requests,
  now,
  assigned = false,
  myRequestIsAssigned = false,
}: {
  requests: WallRequest[];
  now: Date;
  assigned?: boolean;
  myRequestIsAssigned?: boolean;
}) {
  if (requests.length === 0) {
    return (
      <p className="text-muted-foreground text-detail text-center">
        {assigned ? "No requests" : "No requests yet"}
      </p>
    );
  }
  const ordered = [...requests.filter((r) => r.isMine), ...requests.filter((r) => !r.isMine)];
  return (
    <div role="group" aria-label="Prayer requests">
      <ListCard>
        {ordered.map((request) => (
          <li key={request.id} data-testid="wall-request" className="py-3.5">
            <PrayerRequestRow request={request} time={assigned ? undefined : timeAgo(request.updatedAt, now)}>
              {request.isMine && myRequestIsAssigned && (
                <p className="text-success flex items-center gap-[5px] pt-0.5 text-sm font-semibold">
                  <Check aria-hidden strokeWidth={2.4} className="size-[15px] shrink-0" />
                  Someone is praying for this
                </p>
              )}
            </PrayerRequestRow>
          </li>
        ))}
      </ListCard>
    </div>
  );
}
