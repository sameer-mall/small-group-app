import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getSession, requireMember, requireUser, resolveActiveGroup } from "@/lib/dal";
import { listMeetings } from "@/lib/meetings";
import { listStudies } from "@/lib/studies";
import { studySummary } from "@/lib/study-display";
import { ListCard } from "@/components/list-card";
import { OtherMeetings } from "@/components/other-meetings";
import { PastStudyRow } from "@/components/past-study-row";
import { RefreshOnFocus } from "@/components/refresh-on-focus";
import { Section } from "@/components/section";
import { StartStudyButton } from "@/components/start-study";
import { StudyActionsMenu } from "@/components/study-actions-menu";
import { Page, PageHeader } from "@/components/page";

export default async function StudiesPage() {
  await requireUser("/studies");
  const session = await getSession();
  const organizations = await auth.api.listOrganizations({ headers: await headers() });
  if (organizations.length === 0) redirect("/");

  const group = await resolveActiveGroup(session?.session.activeOrganizationId, organizations);
  const [{ role }, studies, meetings] = await Promise.all([
    requireMember(group.id),
    listStudies(group.id),
    listMeetings(group.id),
  ]);
  const isAdmin = role === "admin";
  const current = studies.find((study) => study.endedAt === null) ?? null;
  const past = studies.filter((study) => study.endedAt !== null);
  const currentStudy = current && { id: current.id, title: current.title, lastDate: current.lastDate };
  const serverToday = new Date().toISOString().slice(0, 10);

  return (
    <Page>
      <RefreshOnFocus />
      <PageHeader title="Studies" detail={`Everything ${group.name} has worked through`} />

      <Section title="Current">
        {current && currentStudy ? (
          <div className="bg-card rounded-card shadow-card flex items-center gap-1 pr-3">
            <Link href="/" className="min-h-tap flex min-w-0 flex-1 flex-col gap-1.5 py-3 pl-4">
              <span className="font-serif text-lg leading-snug font-semibold break-words">{current.title}</span>
              <span className="text-muted-foreground text-sm">{studySummary(current, serverToday)}</span>
            </Link>
            {isAdmin && <StudyActionsMenu study={currentStudy} serverToday={serverToday} />}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">Between studies</p>
        )}
      </Section>

      {past.length > 0 && (
        <Section title="Past">
          <ListCard>
            {past.map((study) => (
              <PastStudyRow key={study.id} study={study} today={serverToday} />
            ))}
          </ListCard>
        </Section>
      )}

      <OtherMeetings meetings={meetings} serverToday={serverToday} />

      {isAdmin && (
        <StartStudyButton
          variant="quiet"
          groupId={group.id}
          current={currentStudy}
          serverToday={serverToday}
        >
          Start a new study
        </StartStudyButton>
      )}
    </Page>
  );
}
