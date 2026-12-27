import { nothingToPrayForCopy } from "@/components/assign-prayers-copy";
import { Avatar } from "@/components/avatar";
import type { PrayerWall } from "@/lib/prayers";

export function YouArePrayingFor({
  assigned,
  posted,
}: {
  assigned: PrayerWall["assigned"];
  posted: boolean;
}) {
  if (!assigned) {
    return (
      <p className="bg-card rounded-card shadow-card text-muted-foreground text-detail px-4 py-3.5">
        {nothingToPrayForCopy(posted)}
      </p>
    );
  }
  return (
    <section className="bg-accent-tint flex flex-col gap-3.5 rounded-[22px] px-[22px] pt-[22px] pb-6">
      <h2 className="text-accent-strong text-sm font-semibold">You&apos;re praying for</h2>
      <blockquote className="font-serif text-[23px] leading-[1.42] tracking-[-0.01em] text-pretty break-words whitespace-pre-line">
        {assigned.body}
      </blockquote>
      <div className="text-detail flex items-center gap-2.5 font-semibold">
        <Avatar name={assigned.authorName} image={assigned.authorImage} />
        <span className="min-w-0 break-words">{assigned.authorName}</span>
      </div>
    </section>
  );
}
