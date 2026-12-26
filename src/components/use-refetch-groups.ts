import { useEffect } from "react";
import type { ActionState } from "@/app/(app)/group/actions";
import { authClient } from "@/lib/auth-client";

export function useRefetchGroupsAfter(state: ActionState) {
  const { refetch } = authClient.useListOrganizations();
  useEffect(() => {
    if (state.success) void refetch();
  }, [state, refetch]);
}
