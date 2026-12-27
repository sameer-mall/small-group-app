import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { notFound } from "next/navigation";
import { requireMember, requireUser } from "@/lib/dal";
import { getRecipe } from "@/lib/recipes";
import { RecipeDeleteButton } from "@/components/recipe-delete-button";
import { ListCard, ListRow } from "@/components/list-card";
import { Page, PageHeader } from "@/components/page";

export default async function RecipePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(`/recipes/${id}`);

  const recipe = await getRecipe(id);
  if (!recipe) notFound();

  await requireMember(recipe.groupId);

  return (
    <Page>
      <PageHeader title={recipe.name} />

      <ListCard>
        {recipe.items.map((item) => (
          <ListRow key={item.id} title={item.label} />
        ))}
      </ListCard>

      <div className="flex flex-col gap-2.5">
        <Link
          href={`/recipes/${recipe.id}/edit`}
          className={buttonVariants()}
        >
          Edit recipe
        </Link>
        <RecipeDeleteButton recipeId={recipe.id} />
      </div>
    </Page>
  );
}
