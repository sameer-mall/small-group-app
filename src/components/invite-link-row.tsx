"use client";

import { LinkIcon } from "lucide-react";
import { ListRow } from "@/components/list-card";
import { Button } from "@/components/ui/button";
import { useCopyText } from "@/components/use-copy-text";

export function InviteLinkRow({ url }: { url: string }) {
  const { copied, copy } = useCopyText(url);

  return (
    <ListRow
      title="Invite link"
      detail={url.replace(/^https?:\/\//, "")}
      trailing={
        <Button type="button" variant="quiet" size="small" onClick={copy}>
          <LinkIcon aria-hidden />
          {copied ? "Copied" : "Copy"}
        </Button>
      }
    />
  );
}
