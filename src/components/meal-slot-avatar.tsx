import { Avatar } from "@/components/avatar";

export interface Claim {
  by: string | null;
  name: string | null;
  image: string | null;
}

export function MealSlotAvatar({ claim, mine }: { claim: Claim; mine: boolean }) {
  if (claim.by === null) {
    return (
      <div className="border-slot-dashed size-9 shrink-0 rounded-full border-[1.5px] border-dashed" />
    );
  }
  if (mine) {
    return (
      <div className="bg-avatar text-avatar-foreground flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold">
        You
      </div>
    );
  }
  return <Avatar name={claim.name ?? "?"} image={claim.image} className="size-9" />;
}
