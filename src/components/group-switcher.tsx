"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Plus, Users } from "lucide-react";
import { authClient, UNREACHABLE_MESSAGE } from "@/lib/auth-client";
import { StartStudySheet } from "@/components/start-study";
import type { CurrentStudy } from "@/components/start-study";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface SwitchableGroup {
  id: string;
  name: string;
  studyTitle: string | null;
}

const BETWEEN = "Between studies";

function Entry({ title, detail }: { title: string; detail: string }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="text-base leading-snug font-medium break-words">{title}</span>
      <span className="text-muted-foreground text-sm font-normal">{detail}</span>
    </span>
  );
}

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
  const [starting, setStarting] = useState(false);

  async function switchTo(groupId: string) {
    setError(null);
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
          render={<Button variant="quiet" size="small" className="max-w-full shrink" />}
        >
          <Users aria-hidden />
          <span className="min-w-0 truncate">{group.name}</span>
          <ChevronDown aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-[min(20.5rem,calc(100vw-2.5rem))]">
          <div className="px-3 pt-2 pb-1">
            <Entry
              title={group.name}
              detail={`${memberCount} ${memberCount === 1 ? "member" : "members"}`}
            />
          </div>
          <DropdownMenuItem className="pl-6">
            <Entry
              title={current?.title ?? BETWEEN}
              detail={current ? "Current study" : "No current study"}
            />
            <Check aria-hidden />
          </DropdownMenuItem>
          {latestPast && (
            <DropdownMenuItem render={<Link href={`/studies/${latestPast.id}`} />} className="pl-6">
              <Entry title={latestPast.title} detail="Finished" />
            </DropdownMenuItem>
          )}
          <DropdownMenuItem render={<Link href="/studies" />} className="pl-6">
            All studies
          </DropdownMenuItem>
          {isAdmin && (
            <DropdownMenuItem onClick={() => setStarting(true)} className="pl-6">
              <Plus aria-hidden />
              Start a new study
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          {otherGroups.map((other) => (
            <DropdownMenuItem key={other.id} onClick={() => switchTo(other.id)}>
              <Entry title={other.name} detail={other.studyTitle ?? BETWEEN} />
            </DropdownMenuItem>
          ))}
          {otherGroups.length > 0 && <DropdownMenuSeparator />}
          <DropdownMenuItem render={<Link href="/create-group" />}>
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
