import { cookies, headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getSession, requireUser, resolveActiveGroup } from "@/lib/dal";
import { listMembers } from "@/lib/groups";
import { AppearanceCard } from "@/components/appearance-card";
import { PasskeysCard } from "@/components/passkeys-card";
import { ProfileCard } from "@/components/profile-card";
import { NotificationsCard } from "@/components/notifications-card";
import { RenameGroupCard } from "@/components/rename-group-card";
import { ReportProblemDialog } from "@/components/report-problem-dialog";
import { SignOutButton } from "@/components/sign-out-button";
import { WhatsNewCard } from "@/components/whats-new-card";
import { avatarsEnabled } from "@/lib/avatar-storage";
import { passkeyMethod } from "@/lib/passkey-device";
import { PASSKEY_COOKIE, passkeysFor } from "@/lib/passkeys";
import { latestRelease } from "@/lib/whats-new";

async function renamableGroup(userId: string) {
  const session = await getSession();
  const organizations = await auth.api.listOrganizations({ headers: await headers() });
  if (organizations.length === 0) return null;
  const { id, name } = await resolveActiveGroup(session?.session.activeOrganizationId, organizations);
  const members = await listMembers(id);
  const isAdmin = members.some((member) => member.userId === userId && member.role === "admin");
  return isAdmin ? { id, name, memberCount: members.length } : null;
}

export default async function SettingsPage() {
  const user = await requireUser();
  const [passkeys, jar, requestHeaders, group] = await Promise.all([
    passkeysFor(user.id),
    cookies(),
    headers(),
    renamableGroup(user.id),
  ]);

  return (
    <main className="flex flex-col gap-4 p-6">
      <h1 className="font-serif text-3xl font-semibold">Settings</h1>

      <ProfileCard
        name={user.name}
        email={user.email}
        image={user.image ?? null}
        enabled={avatarsEnabled}
      />

      <PasskeysCard
        key={passkeys.map((p) => p.id).join(",")}
        method={passkeyMethod(requestHeaders.get("user-agent") ?? "")}
        thisDeviceId={jar.get(PASSKEY_COOKIE)?.value ?? null}
        passkeys={passkeys.map((p) => ({ id: p.id, name: p.name, createdAt: p.createdAt?.toISOString() ?? null }))}
      />

      {group && <RenameGroupCard groupId={group.id} name={group.name} memberCount={group.memberCount} />}

      <AppearanceCard />

      <NotificationsCard />

      <WhatsNewCard latest={latestRelease} />

      <div className="flex flex-col items-center gap-2 pt-2 pb-4">
        <ReportProblemDialog label="Report a problem" look="inline" />
        <SignOutButton />
      </div>
    </main>
  );
}
