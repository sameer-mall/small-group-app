import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getSession, requireUser, resolveActiveGroup } from "@/lib/dal";
import { listMembers, listPendingRequestsForUser } from "@/lib/groups";
import { listMeetings } from "@/lib/meetings";
import { getMembership } from "@/lib/membership";
import { currentStudyTitles, listStudies } from "@/lib/studies";
import type { Study } from "@/lib/studies";
import { betweenStudiesCopy, meetingCountLabel } from "@/lib/study-display";
import { NoGroupHome } from "@/components/no-group-home";
import { GroupSwitcher } from "@/components/group-switcher";
import { ListCard } from "@/components/list-card";
import { MeetingList } from "@/components/meeting-list";
import { NewMeetingSheet } from "@/components/new-meeting-sheet";
import { PastStudyRow } from "@/components/past-study-row";
import { Section } from "@/components/section";
import { StartStudyButton } from "@/components/start-study";
import { WaitingForApproval } from "@/components/waiting-for-approval";
import { Page, PageHeader } from "@/components/page";

function StudyHeading({
  current,
  lastTitle,
  isAdmin,
}: {
  current: Study | null;
  lastTitle: string | null;
  isAdmin: boolean;
}) {
  return (
    <PageHeader
      title={current?.title ?? "Between studies"}
      detail={
        current
          ? `Current study · ${meetingCountLabel(current.meetingCount)}`
          : betweenStudiesCopy(lastTitle, isAdmin)
      }
    />
  );
}

export default async function HomePage() {
  const user = await requireUser();
  const session = await getSession();
  const [organizations, pendingRequests] = await Promise.all([
    auth.api.listOrganizations({ headers: await headers() }),
    listPendingRequestsForUser(user.id),
  ]);

  if (organizations.length === 0) {
    return <NoGroupHome pendingGroups={pendingRequests} />;
  }

  const activeGroup = await resolveActiveGroup(
    session?.session.activeOrganizationId,
    organizations,
  );

  const others = organizations.filter(({ id }) => id !== activeGroup.id);
  const [membership, members, meetings, studies, otherTitles] = await Promise.all([
    getMembership(activeGroup.id, user.id),
    listMembers(activeGroup.id),
    listMeetings(activeGroup.id),
    listStudies(activeGroup.id),
    currentStudyTitles(others.map(({ id }) => id)),
  ]);
  const isAdmin = membership?.role === "admin";
  const current = studies.find((study) => study.endedAt === null) ?? null;
  const past = studies.filter((study) => study.endedAt !== null);
  const currentStudy = current && { id: current.id, title: current.title, lastDate: current.lastDate };
  const serverToday = new Date().toISOString().slice(0, 10);

  return (
    <Page>
      <div className="flex flex-col gap-3">
        <GroupSwitcher
          group={{ id: activeGroup.id, name: activeGroup.name }}
          memberCount={members.length}
          isAdmin={isAdmin}
          current={currentStudy}
          latestPast={past[0] ? { id: past[0].id, title: past[0].title } : null}
          otherGroups={others.map(({ id, name }) => ({ id, name, studyTitle: otherTitles.get(id) ?? null }))}
          serverToday={serverToday}
        />
        <StudyHeading current={current} lastTitle={past[0]?.title ?? null} isAdmin={isAdmin} />
      </div>
      <MeetingList
        meetings={meetings}
        currentStudyId={current?.id ?? null}
        hasStudies={studies.length > 0}
        serverToday={serverToday}
      />
      <div className="flex flex-col gap-2.5">
        {!current && isAdmin && (
          <StartStudyButton
            variant="solid"
            groupId={activeGroup.id}
            current={null}
            serverToday={serverToday}
          >
            Start a new study
          </StartStudyButton>
        )}
        <NewMeetingSheet
          groupId={activeGroup.id}
          currentStudy={current && { id: current.id, title: current.title }}
          variant={!current && isAdmin ? "quiet" : "solid"}
        />
      </div>
      {!current && past.length > 0 && (
        <Section title="Past studies">
          <ListCard>
            {past.map((study) => (
              <PastStudyRow key={study.id} study={study} today={serverToday} />
            ))}
          </ListCard>
        </Section>
      )}
      {pendingRequests.length > 0 && (
        <div className="flex flex-col gap-4">
          {pendingRequests.map((request) => (
            <WaitingForApproval key={request.groupId} groupName={request.groupName} />
          ))}
        </div>
      )}
    </Page>
  );
}
