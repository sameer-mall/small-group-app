"use client";

import { useRef } from "react";
import type { ReactNode } from "react";
import { DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export function SheetActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-2.5">{children}</div>;
}

export function BottomSheet({
  title,
  description,
  focusSheet = false,
  children,
}: {
  title: string;
  description?: string;
  focusSheet?: boolean;
  children: ReactNode;
}) {
  const sheet = useRef<HTMLDivElement>(null);
  return (
    <DialogContent ref={sheet} initialFocus={focusSheet ? sheet : undefined}>
      <div className="flex min-h-9 shrink-0 items-center pr-12 pb-1">
        <DialogTitle>{title}</DialogTitle>
      </div>
      <div className="-mx-5 -mb-2 flex min-h-0 flex-col gap-5 overflow-y-auto px-5 pt-4 pb-2">
        {description && <DialogDescription className="-mt-3">{description}</DialogDescription>}
        {children}
      </div>
    </DialogContent>
  );
}
