import Link from "next/link";
import { ListCard } from "@/components/list-card";
import { Page, PageHeader } from "@/components/page";
import { SignOutButton } from "@/components/sign-out-button";
import { buttonVariants } from "@/components/ui/button";
import { WaitingForApprovalRow } from "@/components/waiting-for-approval";

export function NoGroupHome({
  pendingGroups = [],
}: {
  pendingGroups?: { groupId: string; groupName: string }[];
}) {
  return (
    <Page className="max-w-md">
      <PageHeader title="Small Group" detail="To join a group, ask its admin for the invite link." />
      {pendingGroups.length > 0 && (
        <ListCard>
          {pendingGroups.map((group) => (
            <WaitingForApprovalRow key={group.groupId} groupName={group.groupName} />
          ))}
        </ListCard>
      )}
      <div className="flex flex-col gap-3.5">
        <Link href="/create-group" className={buttonVariants()}>
          Create a group
        </Link>
        <SignOutButton />
      </div>
    </Page>
  );
}
