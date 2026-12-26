import { cookies, headers } from "next/headers";
import { requireUser } from "@/lib/dal";
import { AppearanceCard } from "@/components/appearance-card";
import { PasskeysCard } from "@/components/passkeys-card";
import { ProfileCard } from "@/components/profile-card";
import { NotificationsCard } from "@/components/notifications-card";
import { ReportProblemDialog } from "@/components/report-problem-dialog";
import { SignOutButton } from "@/components/sign-out-button";
import { WhatsNewCard } from "@/components/whats-new-card";
import { avatarsEnabled } from "@/lib/avatar-storage";
import { passkeyMethod } from "@/lib/passkey-device";
import { PASSKEY_COOKIE, passkeysFor } from "@/lib/passkeys";
import { latestRelease } from "@/lib/whats-new";

export default async function SettingsPage() {
  const user = await requireUser();
  const [passkeys, jar, requestHeaders] = await Promise.all([passkeysFor(user.id), cookies(), headers()]);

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
