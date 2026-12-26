export function passkeyRpID(baseURL: string, override?: string): string {
  return override ?? new URL(baseURL).hostname;
}
