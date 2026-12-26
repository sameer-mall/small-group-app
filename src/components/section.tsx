import type { ReactNode } from "react";

export function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex min-h-6 items-center justify-between gap-3 px-0.5">
        <h2 className="text-muted-foreground min-w-0 text-sm font-semibold break-words">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
