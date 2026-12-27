"use client";

import { Bell } from "lucide-react";
import { ListRow } from "@/components/list-card";
import { SettingsIcon } from "@/components/settings-icon";
import { usePushNotifications } from "@/components/use-push-notifications";
import type { CardState } from "@/lib/notifications-state";
import { cn } from "@/lib/utils";

const EXPLANATIONS: Partial<Record<CardState, string>> = {
  unsupported: "Needs the Home Screen app. In Safari, tap Share, then Add to Home Screen.",
  blocked: "Blocked. Allow them in your phone's Settings, under Notifications.",
};

function Switch({ on, disabled, onToggle }: { on: boolean; disabled: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Notifications"
      disabled={disabled}
      onClick={onToggle}
      className="min-h-tap focus-visible:outline-ring -my-2 flex shrink-0 cursor-pointer items-center rounded-full focus-visible:outline-2 disabled:cursor-default disabled:opacity-50"
    >
      <span
        className={cn(
          "relative h-[30px] w-[50px] rounded-full transition-colors",
          on ? "bg-primary" : "bg-border",
        )}
      >
        <span
          className={cn(
            "bg-primary-foreground absolute top-[3px] size-6 rounded-full transition-all",
            on ? "right-[3px]" : "left-[3px]",
          )}
        />
      </span>
    </button>
  );
}

export function NotificationsRow() {
  const { state, error, pending, toggle } = usePushNotifications();

  return (
    <ListRow
      title="Notifications"
      detail={state ? EXPLANATIONS[state] : undefined}
      leading={<SettingsIcon icon={Bell} />}
      trailing={
        state !== null &&
        state !== "unsupported" && (
          <Switch on={state === "on"} disabled={state === "blocked" || pending} onToggle={toggle} />
        )
      }
    >
      {error && <p className="text-destructive pb-3 text-sm">{error}</p>}
    </ListRow>
  );
}
