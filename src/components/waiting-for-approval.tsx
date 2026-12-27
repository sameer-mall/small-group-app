import { ListCard, ListRow } from "@/components/list-card";

export const WAITING_FOR_APPROVAL = "Waiting for approval from an admin.";

export function WaitingForApprovalRow({ groupName }: { groupName: string }) {
  return <ListRow title={groupName} detail={WAITING_FOR_APPROVAL} />;
}

export function WaitingForApproval({ groupName }: { groupName: string }) {
  return (
    <ListCard>
      <WaitingForApprovalRow groupName={groupName} />
    </ListCard>
  );
}
