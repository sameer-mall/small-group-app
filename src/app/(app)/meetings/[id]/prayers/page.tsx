import { notFound } from "next/navigation";
import { requireMember, requireUser } from "@/lib/dal";
import { getMeeting } from "@/lib/meetings";
import { getPrayerWall } from "@/lib/prayers";
import { formatMeetingDate } from "@/lib/utils";
import { PrayerWall } from "@/components/prayer-wall";
import { PrayerWallFeed } from "@/components/prayer-wall-feed";
import { WallStatusPill } from "@/components/wall-status-pill";
import { YouArePrayingFor } from "@/components/you-are-praying-for";
import { RefreshOnFocus } from "@/components/refresh-on-focus";
import { RefreshWhileOpen } from "@/components/refresh-while-open";
import { Page, PageHeader } from "@/components/page";

export default async function PrayerWallPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/meetings/${id}/prayers`);
  const meeting = await getMeeting(id);
  if (!meeting) notFound();
  await requireMember(meeting.groupId);
  const wall = await getPrayerWall(user.id, meeting.id);
  const assigned = wall.status === "drawn";
  const now = new Date();

  return (
    <Page className="gap-4">
      <RefreshOnFocus />
      {!assigned && (
        <RefreshWhileOpen meetingDate={meeting.date} serverToday={now.toISOString().slice(0, 10)} />
      )}
      <PageHeader
        title="Prayer wall"
        detail={`${meeting.title} · ${formatMeetingDate(meeting.date, { weekday: "long", month: "short", day: "numeric" })}`}
      />
      <section className="bg-card rounded-card shadow-card flex flex-col gap-4 p-[18px]">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-serif text-[19px] font-semibold">
            {assigned ? "This week" : "This week's requests"}
          </h2>
          <WallStatusPill assigned={assigned} requestCount={wall.requests.length} meetingDate={meeting.date} />
        </div>
        {assigned ? (
          <>
            <YouArePrayingFor assigned={wall.assigned} posted={wall.mine !== null} />
            <div className="bg-divider h-px" />
            <p className="text-muted-foreground text-sm font-semibold">
              Everyone&apos;s requests
            </p>
            <PrayerWallFeed
              requests={wall.requests}
              now={now}
              assigned
              myRequestIsAssigned={wall.myRequestIsAssigned}
            />
          </>
        ) : (
          <PrayerWall wall={wall} meetingId={meeting.id} currentUserId={user.id}>
            <PrayerWallFeed requests={wall.requests} now={now} />
          </PrayerWall>
        )}
      </section>
    </Page>
  );
}
