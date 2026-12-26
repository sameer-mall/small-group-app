import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { avatarsEnabled } from "@/lib/avatar-storage";
import { safeNextPath } from "@/lib/utils";
import { AvatarPicker } from "@/components/avatar-picker";
import { WelcomeForm } from "./welcome-form";
import { PageTitle } from "@/components/page";

export default async function WelcomePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  const { next } = await searchParams;
  const safeNext = safeNextPath(next);
  if (!session) redirect("/sign-in");
  if (session.user.name.trim()) redirect(safeNext);

  const showPhoto = avatarsEnabled || Boolean(session.user.image);
  const heading = (
    <div className="mx-auto w-full max-w-sm text-center">
      <PageTitle>Welcome</PageTitle>
      <p className="text-muted-foreground mt-2">
        What should the group call you? Your name shows on meal claims and prayers.
      </p>
    </div>
  );

  return (
    <main className="flex min-h-dvh flex-col bg-background">
      {showPhoto ? (
        <AvatarPicker
          name=""
          image={session.user.image ?? null}
          enabled={avatarsEnabled}
          layout="page"
          hint="So the group knows your face. Optional."
        >
          {heading}
        </AvatarPicker>
      ) : (
        <div className="px-5 pt-16">{heading}</div>
      )}
      <div className="px-5 pt-6 pb-6">
        <WelcomeForm next={safeNext} />
      </div>
    </main>
  );
}
