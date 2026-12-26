import { useSyncExternalStore } from "react";

const unsubscribe = () => undefined;
const subscribeToNothing = () => unsubscribe;

export function useClientValue<T extends string | boolean>(read: () => T, onServer: T): T {
  return useSyncExternalStore(subscribeToNothing, read, () => onServer);
}

const localToday = () => new Date().toLocaleDateString("en-CA");

export function useToday(serverToday: string): string {
  return useClientValue(localToday, serverToday);
}
