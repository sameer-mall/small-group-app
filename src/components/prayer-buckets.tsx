import { viewerFirst } from "@/components/assign-prayers-copy";
import { ListCard } from "@/components/list-card";
import type { WallPerson } from "@/lib/prayers";

export function PrayerBuckets({
  writing,
  notJoined,
  currentUserId,
}: {
  writing: WallPerson[];
  notJoined: WallPerson[];
  currentUserId: string;
}) {
  const rows = [
    { label: "Writing", members: writing },
    { label: "Not joined", members: notJoined },
  ].filter((row) => row.members.length > 0);

  if (rows.length === 0) return null;

  return (
    <ListCard>
      {rows.map((row) => (
        <li key={row.label} className="text-detail flex min-h-12 items-center gap-3 py-2">
          <span className="text-muted-foreground w-[92px] shrink-0">{row.label}</span>
          <span className="min-w-0 flex-1 break-words">
            {viewerFirst(row.members, currentUserId, "You").join(", ")}
          </span>
        </li>
      ))}
    </ListCard>
  );
}
