import { getMealPlan } from "@/lib/meals";
import { listRecipes } from "@/lib/recipes";
import { ListCard } from "@/components/list-card";
import type { Viewer } from "@/components/meal-slot-avatar";
import { MealSlotRow } from "@/components/meal-slot-row";
import { RecipePicker } from "@/components/recipe-picker";
import { AddAdhocItem } from "@/components/add-adhoc-item";
import { ChangeMealDialog } from "@/components/change-meal-dialog";
import { changeMealWarning } from "@/components/change-meal-copy";

export async function MealSection({
  meetingId,
  groupId,
  viewer,
  isAdmin,
}: {
  meetingId: string;
  groupId: string;
  viewer: Viewer;
  isAdmin: boolean;
}) {
  const [plan, recipes] = await Promise.all([getMealPlan(meetingId), listRecipes(groupId)]);

  if (!plan) {
    return (
      <section className="bg-card rounded-card shadow-card flex flex-col gap-3 px-4 pt-3.5 pb-4">
        <h2 className="flex min-h-9 items-center font-serif text-xl font-semibold tracking-[-0.01em]">Meal</h2>
        <RecipePicker meetingId={meetingId} recipes={recipes} />
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex min-h-9 items-center justify-between gap-3">
        <h2 className="min-w-0 font-serif text-xl font-semibold tracking-[-0.01em] break-words">
          {plan.recipeName ?? "This week's meal"}
        </h2>
        <ChangeMealDialog
          meetingId={meetingId}
          recipes={recipes}
          currentRecipeId={plan.recipeId}
          warning={changeMealWarning(plan.items)}
        />
      </div>
      <ListCard>
        {plan.items.map((item) => (
          <MealSlotRow
            key={item.id}
            item={item}
            meetingId={meetingId}
            viewer={viewer}
            isAdmin={isAdmin}
          />
        ))}
        <AddAdhocItem meetingId={meetingId} />
      </ListCard>
    </section>
  );
}
