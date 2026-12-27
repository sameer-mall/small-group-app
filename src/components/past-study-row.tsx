import { ListLink } from "@/components/list-card";
import type { Study } from "@/lib/studies";
import { studySummary } from "@/lib/study-display";

export function PastStudyRow({ study, today }: { study: Study; today: string }) {
  return <ListLink href={`/studies/${study.id}`} serif title={study.title} detail={studySummary(study, today)} />;
}
