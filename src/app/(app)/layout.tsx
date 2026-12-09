import { Suspense, type ReactNode } from "react";
import { cookies, headers } from "next/headers";
import { requireSessionCookie, requireUser } from "@/lib/dal";
import { whatsNewPopup } from "@/lib/whats-new";
import { AppSkeleton } from "@/components/app-skeleton";
import { TabBar } from "@/components/tab-bar";
import { BackBar } from "@/components/back-bar";
import { LaunchCopy } from "@/components/launch-copy";
import { SentryUser } from "@/components/sentry-user";
import { WhatsNewDialog } from "@/components/whats-new-dialog";
import { PasskeyOffer } from "@/components/passkey-offer";
import { PASSKEY_COOKIE } from "@/lib/passkeys";
import { passkeyMethod } from "@/lib/passkey-device";

// The frame (Back bar, tab bar) goes out before the session is known, so a
// cold launch shows the app's shape while the server function starts and the
// database wakes, not a blank screen. Nothing here may wait on the database:
// requireSessionCookie only reads the request. Who the member is gets
// settled inside the Suspense boundaries, by SignedInChrome and by each page
// (src/app/(app)/pages-authenticate.test.ts holds pages to that).
export default async function AppLayout({ children }: { children: ReactNode }) {
  await requireSessionCookie();

  return (
    <div className="min-h-dvh bg-background">
      {/* Clears the fixed tab bar, which grows by the home-indicator inset. */}
      <div className="pb-[calc(5rem+env(safe-area-inset-bottom))]">
        {/* Off the tabs only, scrolling with the page. Full-height screens off
            the tabs subtract it and the tab bar: min-h-[calc(100dvh-7rem)]. */}
        <BackBar />
        {/* Here, not in a loading.tsx: this boundary stays mounted from screen
            to screen, so the skeleton shows on a page load only. A tab switch
            keeps the current screen up until the next is ready
            (e2e/launch.spec.ts). */}
        <Suspense fallback={<AppSkeleton />}>{children}</Suspense>
      </div>
      <TabBar />
      <Suspense fallback={null}>
        <SignedInChrome />
      </Suspense>
    </div>
  );
}

// Everything in the layout that needs the member. Streams in behind the frame.
async function SignedInChrome() {
  const user = await requireUser();
  const popup = whatsNewPopup(user.whatsNewSeen);
  const [jar, requestHeaders] = await Promise.all([cookies(), headers()]);

  return (
    <>
      <SentryUser id={user.id} name={user.name} email={user.email} />
      {/* The popups wait for LaunchCopy to say the screen is current: a saved
          copy of the home screen would otherwise reopen one dismissed since.
          Once shown they stay mounted, so a dismissal survives the layout
          re-rendering. whatsNewSeen rides along on the session's user row: no
          extra query. */}
      <LaunchCopy>
        <WhatsNewDialog {...popup} />
        <PasskeyOffer
          method={passkeyMethod(requestHeaders.get("user-agent") ?? "")}
          hasPasskey={jar.has(PASSKEY_COOKIE)}
          whatsNewShowing={popup.releases.length > 0}
        />
      </LaunchCopy>
    </>
  );
}
