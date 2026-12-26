import type { ReactNode } from "react";
import { cookies, headers } from "next/headers";
import { requireUser } from "@/lib/dal";
import { whatsNewPopup } from "@/lib/whats-new";
import { TabBar } from "@/components/tab-bar";
import { BackBar } from "@/components/back-bar";
import { LaunchCopy } from "@/components/launch-copy";
import { SentryUser } from "@/components/sentry-user";
import { WhatsNewDialog } from "@/components/whats-new-dialog";
import { PasskeyOffer } from "@/components/passkey-offer";
import { PASSKEY_COOKIE } from "@/lib/passkeys";
import { passkeyMethod } from "@/lib/passkey-device";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const popup = whatsNewPopup(user.whatsNewSeen);
  const [jar, requestHeaders] = await Promise.all([cookies(), headers()]);

  return (
    <div className="min-h-dvh bg-background">
      <SentryUser id={user.id} name={user.name} email={user.email} />
      <div className="relative pb-[calc(5rem+env(safe-area-inset-bottom))]">
        <BackBar />
        {children}
      </div>
      <TabBar />
      <LaunchCopy>
        <WhatsNewDialog {...popup} />
        <PasskeyOffer
          method={passkeyMethod(requestHeaders.get("user-agent") ?? "")}
          hasPasskey={jar.has(PASSKEY_COOKIE)}
          whatsNewShowing={popup.releases.length > 0}
        />
      </LaunchCopy>
    </div>
  );
}
