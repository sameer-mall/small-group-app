import { requireUser } from "@/lib/dal";
import { releases } from "@/lib/whats-new";
import { formatMeetingDate } from "@/lib/utils";
import { Page, PageHeader } from "@/components/page";

export default async function WhatsNewPage() {
  await requireUser();

  return (
    <Page>
      <PageHeader title="What's new" detail="The latest changes to the app" />
      {releases.map((release) => (
        <article key={release.id} className="bg-card rounded-card shadow-card flex flex-col gap-2 p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="min-w-0 font-serif text-[17px] font-semibold break-words">
              {release.title}
            </h2>
            <span className="text-muted-foreground shrink-0 text-right text-xs">
              {formatMeetingDate(release.date, { month: "short", day: "numeric", year: "numeric" })}
            </span>
          </div>
          <p className="text-prayer text-[15px] leading-[1.55]">{release.body}</p>
        </article>
      ))}
    </Page>
  );
}
