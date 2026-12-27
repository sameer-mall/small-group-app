import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { nothingToPrayForCopy } from "@/components/assign-prayers-copy";
import { ListCard } from "@/components/list-card";
import { PrayerRequestRow } from "@/components/prayer-request-row";
import { RefreshWhileOpen } from "@/components/refresh-while-open";
import { ShareRequestButton } from "@/components/share-request-button";
import { buttonVariants } from "@/components/ui/button";
import { getPrayerWall } from "@/lib/prayers";
import type { PrayerWall } from "@/lib/prayers";

function wallStatus({ status, requests }: PrayerWall) {
  if (status === "drawn") return "Assigned";
  if (requests.length === 0) return "No requests yet";
  return `${requests.length} ${requests.length === 1 ? "request" : "requests"}`;
}

function AssignedRow({ wall }: { wall: PrayerWall }) {
  if (!wall.assigned) {
    return (
      <li className="text-muted-foreground text-detail py-3.5">{nothingToPrayForCopy(wall.mine !== null)}</li>
    );
  }
  const { authorName, authorImage, body } = wall.assigned;
  return (
    <li className="flex flex-col gap-2.5 py-3.5">
      <h3 className="text-accent-strong text-sm font-semibold">You&apos;re praying for</h3>
      <PrayerRequestRow request={{ name: authorName, image: authorImage, body, isMine: false }} />
    </li>
  );
}

function OpenRows({ wall, wallHref }: { wall: PrayerWall; wallHref: string }) {
  return (
    <>
      {wall.requests.slice(0, 2).map((request) => (
        <li key={request.id} className="py-3.5">
          <PrayerRequestRow request={request} clamped />
        </li>
      ))}
      {!wall.mine && (
        <li className="pt-3.5 pb-4">
          {wall.viewerJoined ? (
            <Link href={wallHref} className={buttonVariants({ variant: "quiet" })}>
              Share a request
            </Link>
          ) : (
            <ShareRequestButton meetingId={wall.meetingId} wallHref={wallHref} />
          )}
        </li>
      )}
    </>
  );
}

export async function PrayerPreviewCard({
  meetingId,
  meetingDate,
  currentUserId,
}: {
  meetingId: string;
  meetingDate: string;
  currentUserId: string;
}) {
  const wall = await getPrayerWall(currentUserId, meetingId);
  const assigned = wall.status === "drawn";
  const wallHref = `/meetings/${meetingId}/prayers`;

  return (
    <section>
      {!assigned && (
        <RefreshWhileOpen meetingDate={meetingDate} serverToday={new Date().toISOString().slice(0, 10)} />
      )}
      <ListCard>
        <li>
          <Link
            href={wallHref}
            className="focus-visible:outline-ring flex min-h-14 items-center justify-between gap-3 focus-visible:outline-2 focus-visible:-outline-offset-2"
          >
            <h2 className="font-serif text-xl font-semibold tracking-[-0.01em]">Prayer wall</h2>
            <span className="text-muted-foreground flex shrink-0 items-center gap-1 text-sm">
              {wallStatus(wall)}
              <ChevronRight aria-hidden className="size-[18px]" />
            </span>
          </Link>
        </li>
        {assigned ? <AssignedRow wall={wall} /> : <OpenRows wall={wall} wallHref={wallHref} />}
      </ListCard>
    </section>
  );
}
