import type { ActionState } from "@/app/(app)/meals/actions";
import { UNREACHABLE_MESSAGE } from "@/lib/auth-client";

export function orUnreachable<Args extends unknown[]>(
  action: (...args: Args) => Promise<ActionState>,
) {
  return async (...args: Args): Promise<ActionState> => {
    try {
      return await action(...args);
    } catch (err) {
      const fetchFailed = err instanceof TypeError;
      if (!fetchFailed) throw err;
      return { error: UNREACHABLE_MESSAGE, success: false };
    }
  };
}
