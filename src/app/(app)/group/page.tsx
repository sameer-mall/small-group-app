import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, authBaseURL } from "@/lib/auth";
import { getSession, requireMember, requireUser, resolveActiveGroup } from "@/lib/dal";
import { getInviteCode, listMembers, listPendingRequests } from "@/lib/groups";
import { GroupActionsMenu } from "@/components/group-actions-menu";
import { InviteLinkRow } from "@/components/invite-link-row";
import { ListCard } from "@/components/list-card";
import { MemberRow } from "@/components/member-row";
import { Page, PageHeader } from "@/components/page";
import { PendingRequestRow } from "@/components/pending-request-row";
import { Section } from "@/components/section";

export default async function GroupPage() {
  const user = await requireUser();
  const session = await getSession();
  const organizations = await auth.api.listOrganizations({ headers: await headers() });

  if (organizations.length === 0) {
    redirect("/");
  }

  const { id: groupId, name } = await resolveActiveGroup(
    session?.session.activeOrganizationId,
    organizations,
  );

  const { role } = await requireMember(groupId);
  const isAdmin = role === "admin";

  const [members, pendingRequests, code] = await Promise.all([
    listMembers(groupId),
    isAdmin ? listPendingRequests(groupId) : Promise.resolve([]),
    getInviteCode(groupId),
  ]);

  return (
    <Page>
      <PageHeader
        title={name}
        action={<GroupActionsMenu groupId={groupId} name={name} isAdmin={isAdmin} />}
      />

      {pendingRequests.length > 0 && (
        <ListCard>
          {pendingRequests.map((request) => (
            <PendingRequestRow key={request.id} request={request} />
          ))}
        </ListCard>
      )}

      <ListCard>
        <InviteLinkRow url={`${authBaseURL}/join/${code}`} />
      </ListCard>

      <Section title={members.length === 1 ? "1 member" : `${members.length} members`}>
        <ListCard>
          {members.map((member) => {
            const isSelf = member.userId === user.id;
            return (
              <MemberRow
                key={member.userId}
                member={member}
                groupId={groupId}
                isSelf={isSelf}
                canManage={isAdmin && !isSelf}
              />
            );
          })}
        </ListCard>
      </Section>
    </Page>
  );
}
