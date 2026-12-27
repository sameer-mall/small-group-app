import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { avatarsEnabled } from "@/lib/avatar-storage";
import { safeNextPath } from "@/lib/utils";
import { AvatarPicker } from "@/components/avatar-picker";
import { Page, PageHeader } from "@/components/page";
import { WelcomeForm } from "./welcome-form";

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

  return (
    <Page className="mx-auto w-full max-w-md">
      <PageHeader
        title="Welcome"
        detail={
          showPhoto
            ? "Your name and photo show on meals and prayers."
            : "Your name shows on meals and prayers."
        }
      />
      {showPhoto && (
        <div className="flex flex-col gap-2.5">
          <p className="text-sm leading-[1.2] font-semibold">Photo (optional)</p>
          <AvatarPicker name="" image={session.user.image ?? null} enabled={avatarsEnabled} />
        </div>
      )}
      <WelcomeForm next={safeNext} />
    </Page>
  );
}
