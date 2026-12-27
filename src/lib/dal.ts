import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import * as Sentry from "@sentry/nextjs";
import { auth } from "@/lib/auth";
import { itemAt } from "@/lib/item-at";
import { getMembership } from "@/lib/membership";

export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

async function resolveNextPath(nextPath?: string) {
  if (nextPath) return nextPath;
  return (await headers()).get("x-pathname") ?? undefined;
}

export async function requireUser(nextPath?: string) {
  const session = await getSession();
  const path = await resolveNextPath(nextPath);
  if (!session) {
    redirect(path ? `/sign-in?next=${encodeURIComponent(path)}` : "/sign-in");
  }
  Sentry.setUser({ id: session.user.id });
  if (!session.user.name.trim()) {
    redirect(path ? `/welcome?next=${encodeURIComponent(path)}` : "/welcome");
  }
  return session.user;
}

export async function requireAccount() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  Sentry.setUser({ id: session.user.id });
  return session.user;
}

export async function openGroup(groupId: string) {
  await auth.api.setActiveOrganization({
    body: { organizationId: groupId },
    headers: await headers(),
  });
}

export async function resolveActiveGroup<T extends { id: string }>(
  activeOrganizationId: string | null | undefined,
  organizations: T[],
): Promise<T> {
  const active = organizations.find((org) => org.id === activeOrganizationId);
  if (active) return active;
  const fallback = itemAt(organizations, 0);
  await openGroup(fallback.id);
  return fallback;
}

export async function requireMember(groupId: string) {
  const user = await requireUser();
  const membership = await getMembership(groupId, user.id);
  if (!membership) notFound();
  return { user, role: membership.role };
}
