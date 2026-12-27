import { redirect } from "next/navigation";
import { requireUser } from "@/lib/dal";
import { getGroupByInviteCode, getMembership, getPendingRequest } from "@/lib/groups";
import { Page, PageHeader } from "@/components/page";
import { WAITING_FOR_APPROVAL } from "@/components/waiting-for-approval";
import { Button } from "@/components/ui/button";
import { requestToJoinAction } from "../actions";

export default async function JoinPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const user = await requireUser(`/join/${code}`);

  const group = await getGroupByInviteCode(code);
  if (!group) {
    return (
      <Page className="max-w-md">
        <PageHeader title="Invite link not found" detail="Ask the group admin for a new one." />
      </Page>
    );
  }

  const membership = await getMembership(group.groupId, user.id);
  if (membership) redirect("/");

  const pending = await getPendingRequest(group.groupId, user.id);
  if (pending) {
    return (
      <Page className="max-w-md">
        <PageHeader title={group.name} detail={WAITING_FOR_APPROVAL} />
      </Page>
    );
  }

  return (
    <Page className="max-w-md">
      <PageHeader title={group.name} detail="An admin will approve your request." />
      <form action={requestToJoinAction.bind(null, code)}>
        <Button type="submit">Ask to join</Button>
      </form>
    </Page>
  );
}
