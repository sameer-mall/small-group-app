"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Plus } from "lucide-react";
import { authClient, UNREACHABLE_MESSAGE } from "@/lib/auth-client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface SwitchableGroup {
  id: string;
  name: string;
}

export function GroupSwitcher({
  groups,
  activeGroupId,
  activeGroupName,
}: {
  groups: SwitchableGroup[];
  activeGroupId: string;
  activeGroupName: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const words = activeGroupName.split(" ");
  const lastWord = words[words.length - 1];
  const lead = words.slice(0, -1).join(" ");

  async function handleSelect(groupId: string) {
    if (groupId === activeGroupId) return;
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
    <div className="flex flex-col gap-2">
      <h1 className="font-serif text-3xl font-semibold">
        <DropdownMenu>
          <DropdownMenuTrigger className="text-left break-words">
            {lead && `${lead} `}
            <span className="whitespace-nowrap">
              {lastWord}
              <ChevronDown
                size={22}
                strokeWidth={2}
                className="text-tertiary ml-1.5 inline-block align-middle"
              />
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-auto min-w-56">
            <DropdownMenuRadioGroup value={activeGroupId} onValueChange={handleSelect}>
              {groups.map((group) => (
                <DropdownMenuRadioItem
                  key={group.id}
                  value={group.id}
                  closeOnClick
                  className="min-h-tap"
                >
                  {group.name}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href="/create-group" />} className="min-h-tap">
              <Plus />
              Create a group
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </h1>
      {error && <p className="text-destructive text-sm">{error}</p>}
    </div>
  );
}
