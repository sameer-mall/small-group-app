import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Page({ className, children }: { className?: string; children: ReactNode }) {
  return <main className={cn("flex flex-col gap-6 px-5 pt-7 pb-6", className)}>{children}</main>;
}

export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="min-w-0 font-serif text-3xl leading-[1.16] font-semibold tracking-[-0.02em] text-balance break-words">
      {children}
    </h1>
  );
}

export function PageHeader({
  title,
  detail,
  action,
}: {
  title: string;
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-[5px]">
        <PageTitle>{title}</PageTitle>
        {detail && <p className="text-muted-foreground text-detail leading-[1.4] break-words">{detail}</p>}
      </div>
      {action}
    </div>
  );
}
