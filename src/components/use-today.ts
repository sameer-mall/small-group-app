import { useClientValue } from "@/components/use-client-value";

const localToday = () => new Date().toLocaleDateString("en-CA");

export function useToday(serverToday: string): string {
  return useClientValue(localToday, serverToday);
}
