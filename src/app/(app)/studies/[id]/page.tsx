import { notFound } from "next/navigation";
import { requireMember, requireUser } from "@/lib/dal";
import { listMeetings } from "@/lib/meetings";
import { getStudy } from "@/lib/studies";
import { studySummary } from "@/lib/study-display";
import { ListCard } from "@/components/list-card";
import { MeetingRow } from "@/components/meeting-row";
import { Section } from "@/components/section";

export default async function StudyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(`/studies/${id}`);

  const study = await getStudy(id);
  if (!study) notFound();
  await requireMember(study.groupId);

  const meetings = (await listMeetings(study.groupId))
    .filter((meeting) => meeting.studyId === study.id)
    .reverse();

  return (
    <main className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-serif text-3xl leading-tight font-semibold break-words">{study.title}</h1>
        <p className="text-muted-foreground text-sm">
          {study.endedAt ? "Finished" : "Current study"} ·{" "}
          {studySummary(study, new Date().toISOString().slice(0, 10))}
        </p>
      </div>
      {meetings.length > 0 && (
        <Section title="Meetings">
          <ListCard>
            {meetings.map((meeting) => (
              <MeetingRow key={meeting.id} meeting={meeting} />
            ))}
          </ListCard>
        </Section>
      )}
    </main>
  );
}
