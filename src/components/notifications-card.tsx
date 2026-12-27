"use client";

import { usePushNotifications } from "@/components/use-push-notifications";
import { cn } from "@/lib/utils";

const EXPLAINER = "A heads-up when someone adds a meeting, sets a meal, or shares a recipe.";

export function NotificationsCard() {
  const { state, error, pending, toggle } = usePushNotifications();

  return (
    <div className="bg-card rounded-card shadow-card flex flex-col gap-2.5 p-4">
      <p className="text-muted-foreground text-sm font-semibold">Notifications</p>
      {state === "unsupported" ? (
        <p className="text-sm">
          Notifications need the Home Screen app. In Safari, tap Share, then Add to Home Screen, and open
          Small Group from there.
        </p>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <p id="notifications-switch-label" className="text-strong font-medium">
              Notify me on this device
            </p>
            {state !== null && (
              <button
                type="button"
                role="switch"
                aria-checked={state === "on"}
                aria-labelledby="notifications-switch-label"
                disabled={state === "blocked" || pending}
                onClick={toggle}
                className="min-h-tap flex shrink-0 items-center disabled:opacity-50"
              >
                <span
                  className={cn(
                    "relative h-7 w-12 rounded-full transition-colors",
                    state === "on" ? "bg-primary" : "bg-border",
                  )}
                >
                  <span
                    className={cn(
                      "bg-primary-foreground absolute top-[3px] size-[22px] rounded-full transition-all",
                      state === "on" ? "right-[3px]" : "left-[3px]",
                    )}
                  />
                </span>
              </button>
            )}
          </div>
          {state === "blocked" ? (
            <p className="text-muted-foreground text-xs">
              Notifications are blocked for Small Group. Turn them on in your phone&apos;s Settings, under
              Notifications.
            </p>
          ) : (
            <p className="text-muted-foreground text-xs">{EXPLAINER}</p>
          )}
          {error && <p className="text-destructive text-xs">{error}</p>}
        </>
      )}
    </div>
  );
}
