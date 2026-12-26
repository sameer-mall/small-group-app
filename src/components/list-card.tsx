import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface RowContent {
  title: string;
  detail?: string;
  serif?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
}

const ROW = "flex w-full items-center gap-3 py-2 text-left";

const PRESSABLE =
  "cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-default";

function rowClass(detail: string | undefined, className?: string) {
  return cn(ROW, detail ? "min-h-[68px]" : "min-h-14", className);
}

function RowContents({ title, detail, serif = false, leading, trailing, chevron }: RowContent & { chevron: boolean }) {
  return (
    <>
      {leading}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={cn(
            "break-words",
            serif ? "font-serif text-lg leading-[1.3] font-semibold" : "text-base leading-[1.3] font-medium",
          )}
        >
          {title}
        </span>
        {detail && <span className="text-muted-foreground text-sm leading-[1.35] break-words">{detail}</span>}
      </span>
      {trailing}
      {chevron && <ChevronRight aria-hidden className="text-muted-foreground size-[18px] shrink-0" />}
    </>
  );
}

export function ListCard({ children }: { children: ReactNode }) {
  return (
    <ul className="bg-card rounded-card shadow-card divide-divider flex flex-col divide-y px-4">{children}</ul>
  );
}

export function ListRow({ children, ...content }: RowContent & { children?: ReactNode }) {
  return (
    <li>
      <div className={rowClass(content.detail)}>
        <RowContents {...content} chevron={false} />
      </div>
      {children}
    </li>
  );
}

export function ListLink({ href, ...content }: RowContent & { href: string }) {
  return (
    <li>
      <Link href={href} className={rowClass(content.detail, PRESSABLE)}>
        <RowContents {...content} chevron />
      </Link>
    </li>
  );
}

export function ListButton({
  onClick,
  disabled = false,
  chevron = true,
  ...content
}: RowContent & { onClick: () => void; disabled?: boolean; chevron?: boolean }) {
  return (
    <li>
      <button type="button" onClick={onClick} disabled={disabled} className={rowClass(content.detail, PRESSABLE)}>
        <RowContents {...content} chevron={chevron} />
      </button>
    </li>
  );
}
