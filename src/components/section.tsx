import type { ReactNode } from "react";

// A small-caps heading over a stack of cards.
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-muted-foreground tracking-label text-xs break-words uppercase">{title}</h2>
      {children}
    </section>
  );
}
