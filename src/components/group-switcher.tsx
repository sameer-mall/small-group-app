"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Plus, Users } from "lucide-react";
import { authClient, UNREACHABLE_MESSAGE } from "@/lib/auth-client";
import { StartStudySheet, type CurrentStudy } from "@/components/start-study";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// `studyTitle` is null for a group between studies.
export type SwitchableGroup = { id: string; name: string; studyTitle: string | null };

const BETWEEN = "Between studies";

function Entry({ title, detail }: { title: string; detail: string }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="text-[15px] leading-snug font-medium break-words">{title}</span>
      <span className="text-muted-foreground text-xs">{detail}</span>
    </span>
  );
}

// The one menu at the top of Meetings: the open group with its studies, then
// the member's other groups. The menu always carries "Create a group" — that
// link used to live only on <NoGroupHome />, which stops rendering the moment
// you have one group, leaving no way to start a second.
//
// `otherGroups` comes from the server render rather than authClient's
// useListOrganizations(): that hook caches the list in a module-level atom
// that createGroup() (a direct DB write, not an authClient call) never
// invalidates, so a freshly created group stayed missing from the menu until
// a full page load.
export function GroupSwitcher({
  group,
  memberCount,
  isAdmin,
  current,
  latestPast,
  otherGroups,
  serverToday,
}: {
  group: { id: string; name: string };
  memberCount: number;
  isAdmin: boolean;
  current: CurrentStudy | null;
  latestPast: { id: string; title: string } | null;
  otherGroups: SwitchableGroup[];
  serverToday: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  // The sheet is a sibling of the menu, which unmounts its content on close.
  const [starting, setStarting] = useState(false);

  async function switchTo(groupId: string) {
    setError(null);
    // A returned error (say, removed from that group meanwhile) still
    // refreshes: the server render then shows which groups are left.
    try {
      await authClient.organization.setActive({ organizationId: groupId });
    } catch {
      setError(UNREACHABLE_MESSAGE);
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="neutral" size="pill" className="text-strong max-w-full shrink" />}
        >
          <Users aria-hidden />
          <span className="min-w-0 truncate">{group.name}</span>
          <ChevronDown aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-[min(20.5rem,calc(100vw-3rem))]">
          <div className="px-2.5 pt-2 pb-1">
            <Entry
              title={group.name}
              detail={`${memberCount} ${memberCount === 1 ? "member" : "members"}`}
            />
          </div>
          {/* Already on screen, so choosing it just closes the menu. */}
          <DropdownMenuItem className="py-2 pr-2.5 pl-6">
            <Entry
              title={current?.title ?? BETWEEN}
              detail={current ? "Current study" : "No current study"}
            />
            <Check aria-hidden />
          </DropdownMenuItem>
          {latestPast && (
            <DropdownMenuItem render={<Link href={`/studies/${latestPast.id}`} />} className="py-2 pr-2.5 pl-6">
              <Entry title={latestPast.title} detail="Finished" />
            </DropdownMenuItem>
          )}
          <DropdownMenuItem render={<Link href="/studies" />} className="pr-2.5 pl-6 text-[15px]">
            All studies
          </DropdownMenuItem>
          {isAdmin && (
            <DropdownMenuItem onClick={() => setStarting(true)} className="pr-2.5 pl-6 text-[15px]">
              <Plus aria-hidden />
              Start a new study
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          {otherGroups.map((other) => (
            <DropdownMenuItem key={other.id} onClick={() => switchTo(other.id)} className="px-2.5 py-2">
              <Entry title={other.name} detail={other.studyTitle ?? BETWEEN} />
            </DropdownMenuItem>
          ))}
          {otherGroups.length > 0 && <DropdownMenuSeparator />}
          <DropdownMenuItem render={<Link href="/create-group" />} className="px-2.5 text-[15px]">
            <Plus aria-hidden />
            Create a group
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {error && <p className="text-destructive text-sm">{error}</p>}
      <StartStudySheet
        open={starting}
        onOpenChange={setStarting}
        groupId={group.id}
        current={current}
        serverToday={serverToday}
      />
    </div>
  );
}
