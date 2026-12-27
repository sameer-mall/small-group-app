"use client";

import { Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { ListRow } from "@/components/list-card";
import { SettingsIcon } from "@/components/settings-icon";
import { useClientValue } from "@/components/use-client-value";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "system", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

function ThemePicker({ className }: { className: string }) {
  const { theme, setTheme } = useTheme();
  const hydrated = useClientValue(() => true, false);
  const selected = hydrated ? (theme ?? "system") : null;

  return (
    <div
      role="radiogroup"
      aria-label="Appearance"
      className={cn("bg-button-quiet flex shrink-0 rounded-full p-[3px]", className)}
    >
      {OPTIONS.map(({ value, label }) => {
        const active = selected === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(value)}
            className={cn(
              "focus-visible:outline-ring relative h-8 flex-1 cursor-pointer rounded-full px-2 text-sm font-semibold after:absolute after:inset-x-0 after:-inset-y-1.5 focus-visible:outline-2 min-[375px]:px-2.5",
              active ? "bg-card text-foreground shadow-card" : "text-button-quiet-foreground",
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function AppearanceRow() {
  return (
    <ListRow
      title="Appearance"
      leading={<SettingsIcon icon={Sun} />}
      trailing={<ThemePicker className="max-[359px]:hidden" />}
    >
      <ThemePicker className="mb-4 min-[360px]:hidden" />
    </ListRow>
  );
}
