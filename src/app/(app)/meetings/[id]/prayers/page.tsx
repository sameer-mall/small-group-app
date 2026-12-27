import { notFound } from "next/navigation";
import { requireMember, requireUser } from "@/lib/dal";
import { getMeeting } from "@/lib/meetings";
import { getPrayerWall } from "@/lib/prayers";
import { PrayerWall } from "@/components/prayer-wall";
import { PrayerWallFeed } from "@/components/prayer-wall-feed";
import { YouArePrayingFor } from "@/components/you-are-praying-for";
import { RefreshOnFocus } from "@/components/refresh-on-focus";
import { RefreshWhileOpen } from "@/components/refresh-while-open";
import { Page, PageHeader } from "@/components/page";
import { Section } from "@/components/section";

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
    <Page>
      <RefreshOnFocus />
      {!assigned && (
        <RefreshWhileOpen meetingDate={meeting.date} serverToday={now.toISOString().slice(0, 10)} />
      )}
      <PageHeader title="Prayer wall" detail={meeting.title} />
      {assigned ? (
        <>
          <YouArePrayingFor assigned={wall.assigned} posted={wall.mine !== null} />
          <Section title="Everyone's requests">
            <PrayerWallFeed
              requests={wall.requests}
              now={now}
              assigned
              myRequestIsAssigned={wall.myRequestIsAssigned}
            />
          </Section>
        </>
      ) : (
        <PrayerWall wall={wall} meetingId={meeting.id} currentUserId={user.id}>
          <PrayerWallFeed requests={wall.requests} now={now} />
        </PrayerWall>
      )}
    </Page>
  );
}
