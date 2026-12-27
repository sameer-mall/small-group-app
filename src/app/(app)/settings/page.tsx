import { cookies, headers } from "next/headers";
import { Gift } from "lucide-react";
import { auth } from "@/lib/auth";
import { getSession, requireUser, resolveActiveGroup } from "@/lib/dal";
import { listMembers } from "@/lib/groups";
import { AppearanceRow } from "@/components/appearance-row";
import { GroupNameRow } from "@/components/group-name-row";
import { ListCard, ListLink } from "@/components/list-card";
import { NotificationsRow } from "@/components/notifications-row";
import { Page, PageHeader } from "@/components/page";
import { PasskeysRow } from "@/components/passkeys-row";
import { ProfileRow } from "@/components/profile-row";
import { ReportProblemRow } from "@/components/report-problem-row";
import { SettingsIcon } from "@/components/settings-icon";
import { SignOutButton } from "@/components/sign-out-button";
import { avatarsEnabled } from "@/lib/avatar-storage";
import { passkeyMethod } from "@/lib/passkey-device";
import { PASSKEY_COOKIE, passkeysFor } from "@/lib/passkeys";

async function activeGroup(userId: string) {
  const session = await getSession();
  const organizations = await auth.api.listOrganizations({ headers: await headers() });
  if (organizations.length === 0) return null;
  const { id, name } = await resolveActiveGroup(session?.session.activeOrganizationId, organizations);
  const members = await listMembers(id);
  const isAdmin = members.some((member) => member.userId === userId && member.role === "admin");
  return { id, name, isAdmin };
}

export default async function SettingsPage() {
  const user = await requireUser();
  const [passkeys, jar, requestHeaders, group] = await Promise.all([
    passkeysFor(user.id),
    cookies(),
    headers(),
    activeGroup(user.id),
  ]);

  return (
    <Page>
      <PageHeader title="Settings" />

      <ListCard>
        <ProfileRow
          name={user.name}
          email={user.email}
          image={user.image ?? null}
          photosEnabled={avatarsEnabled}
        />
      </ListCard>

      <ListCard>
        <PasskeysRow
          method={passkeyMethod(requestHeaders.get("user-agent") ?? "")}
          thisDeviceId={jar.get(PASSKEY_COOKIE)?.value ?? null}
          passkeys={passkeys.map((p) => ({ id: p.id, name: p.name, createdAt: p.createdAt?.toISOString() ?? null }))}
        />
        <NotificationsRow />
        <AppearanceRow />
      </ListCard>

      {group && (
        <ListCard>
          <GroupNameRow groupId={group.id} name={group.name} isAdmin={group.isAdmin} />
        </ListCard>
      )}

      <ListCard>
        <ListLink href="/settings/whats-new" title="What's new" leading={<SettingsIcon icon={Gift} />} />
        <ReportProblemRow />
      </ListCard>

      <SignOutButton />
    </Page>
  );
}
