"use client";

import { useState } from "react";
import { Users } from "lucide-react";
import { ListButton, ListRow } from "@/components/list-card";
import { RenameGroupSheet } from "@/components/rename-group-sheet";
import { SettingsIcon } from "@/components/settings-icon";

export function GroupNameRow({ groupId, name, isAdmin }: { groupId: string; name: string; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const content = { title: "Group name", detail: name, leading: <SettingsIcon icon={Users} /> };

  if (!isAdmin) return <ListRow {...content} />;

  return (
    <>
      <ListButton {...content} onClick={() => setOpen(true)} />
      <RenameGroupSheet groupId={groupId} name={name} open={open} onDone={() => setOpen(false)} />
    </>
  );
}
