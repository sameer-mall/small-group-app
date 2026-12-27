import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { WaitingForApproval } from "@/components/waiting-for-approval";
import { SignOutButton } from "@/components/sign-out-button";
import { PageTitle } from "@/components/page";

export function NoGroupHome({
  pendingGroups = [],
}: {
  pendingGroups?: { groupId: string; groupName: string }[];
}) {
  return (
    <main className="flex min-h-[calc(100dvh-5rem)] flex-col items-center justify-center gap-6 p-5 text-center">
      <div>
        <PageTitle>Small Group</PageTitle>
        <p className="text-muted-foreground mt-2 max-w-sm">
          Meals, prayer, and notes for our weekly small group.
        </p>
      </div>
      {pendingGroups.length > 0 && (
        <div className="flex w-full max-w-sm flex-col gap-4">
          {pendingGroups.map((group) => (
            <WaitingForApproval key={group.groupId} groupName={group.groupName} />
          ))}
        </div>
      )}
      <Link
        href="/create-group"
        className={buttonVariants({ className: "max-w-sm" })}
      >
        Create a group
      </Link>
      <p className="text-muted-foreground max-w-sm text-xs">
        Joining an existing group? Ask its admin for the invite link.
      </p>
      <div className="w-full max-w-sm">
        <SignOutButton />
      </div>
    </main>
  );
}
