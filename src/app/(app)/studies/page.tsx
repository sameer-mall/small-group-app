import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { auth } from "@/lib/auth";
import { getSession, requireMember, requireUser, resolveActiveGroup } from "@/lib/dal";
import { listMeetings } from "@/lib/meetings";
import { listStudies } from "@/lib/studies";
import type { Study } from "@/lib/studies";
import { studySummary } from "@/lib/study-display";
import { BackRowAction } from "@/components/back-bar";
import { ListCard, ListLink, ListRow } from "@/components/list-card";
import { OtherMeetings } from "@/components/other-meetings";
import { PastStudyRow } from "@/components/past-study-row";
import { RefreshOnFocus } from "@/components/refresh-on-focus";
import { Section } from "@/components/section";
import { StartStudyButton } from "@/components/start-study";
import { StudyActionsMenu } from "@/components/study-actions-menu";
import { Page, PageHeader } from "@/components/page";

function CurrentStudyRow({
  study,
  isAdmin,
  serverToday,
}: {
  study: Study;
  isAdmin: boolean;
  serverToday: string;
}) {
  const summary = studySummary(study, serverToday);
  if (!isAdmin) return <ListLink href="/" serif title={study.title} detail={summary} />;
  return (
    <li className="flex items-center gap-3">
      <Link
        href="/"
        className="focus-visible:outline-ring flex min-h-[68px] min-w-0 flex-1 flex-col justify-center gap-0.5 py-2 focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        <span className="font-serif text-lg leading-[1.3] font-semibold break-words">{study.title}</span>
        <span className="text-muted-foreground text-sm leading-[1.35] break-words">{summary}</span>
      </Link>
      <StudyActionsMenu
        study={{ id: study.id, title: study.title, lastDate: study.lastDate }}
        serverToday={serverToday}
      />
    </li>
  );
}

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
      {isAdmin && (
        <BackRowAction>
          <StartStudyButton
            variant="solid"
            size="small"
            label="Start a new study"
            groupId={group.id}
            current={currentStudy}
            serverToday={serverToday}
          >
            <Plus aria-hidden />
            New study
          </StartStudyButton>
        </BackRowAction>
      )}
      <PageHeader title="Studies" />

      <Section title="Current">
        <ListCard>
          {current ? (
            <CurrentStudyRow study={current} isAdmin={isAdmin} serverToday={serverToday} />
          ) : (
            <ListRow title="Between studies" />
          )}
        </ListCard>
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
    </Page>
  );
}
