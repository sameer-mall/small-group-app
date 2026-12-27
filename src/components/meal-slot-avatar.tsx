import { Avatar } from "@/components/avatar";

export interface Claim {
  by: string | null;
  name: string | null;
  image: string | null;
}

export interface Viewer {
  id: string;
  name: string;
  image: string | null;
}

export function MealSlotAvatar({ claim }: { claim: Claim }) {
  return (
    <div aria-hidden className="shrink-0">
      {claim.by === null ? (
        <div className="border-slot-dashed size-9 rounded-full border-[1.5px] border-dashed" />
      ) : (
        <Avatar name={claim.name ?? "?"} image={claim.image} className="size-9" />
      )}
    </div>
  );
}
