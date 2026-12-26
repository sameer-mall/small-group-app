"use client";

import type { ReactNode } from "react";
import { BottomSheet, SheetActions } from "@/components/bottom-sheet";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";

export function ConfirmSheet({
  title,
  description,
  action,
  variant = "solid",
  pending = false,
  error,
  onConfirm,
  children,
}: {
  title: string;
  description?: string;
  action: string;
  variant?: "solid" | "danger";
  pending?: boolean;
  error: string | null;
  onConfirm: () => void;
  children?: ReactNode;
}) {
  return (
    <BottomSheet title={title} description={description}>
      {children}
      {error && <p className="text-destructive text-sm">{error}</p>}
      <SheetActions>
        <Button type="button" variant={variant} disabled={pending} onClick={onConfirm}>
          {action}
        </Button>
        <DialogClose render={<Button type="button" variant="quiet" autoFocus />}>Cancel</DialogClose>
      </SheetActions>
    </BottomSheet>
  );
}
