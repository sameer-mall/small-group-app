import { isRecord } from "@/lib/is-record";

const SQLSTATE = { uniqueViolation: "23505", foreignKeyViolation: "23503" } as const;

export function isPgError(err: unknown, kind: keyof typeof SQLSTATE): boolean {
  let current = err;
  while (isRecord(current)) {
    if (current.code === SQLSTATE[kind]) return true;
    current = current.cause;
  }
  return false;
}
