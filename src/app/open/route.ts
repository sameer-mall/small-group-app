import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { getMembership } from "@/lib/membership";
import { safeNextPath } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const { searchParams, pathname, search } = request.nextUrl;

  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    const signIn = `/sign-in?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(new URL(signIn, request.url));
  }

  const groupId = searchParams.get("group");
  if (
    groupId &&
    groupId !== session.session.activeOrganizationId &&
    (await getMembership(groupId, session.user.id))
  ) {
    await auth.api.setActiveOrganization({
      body: { organizationId: groupId },
      headers: request.headers,
    });
  }

  return NextResponse.redirect(new URL(safeNextPath(searchParams.get("next")), request.url));
}
