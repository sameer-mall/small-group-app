import { useSyncExternalStore } from "react";

const unsubscribe = () => undefined;
const subscribeToNothing = () => unsubscribe;

export function useClientValue<T extends string | boolean>(read: () => T, onServer: T): T {
  return useSyncExternalStore(subscribeToNothing, read, () => onServer);
}
