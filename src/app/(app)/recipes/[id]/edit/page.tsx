import { notFound } from "next/navigation";
import { requireMember, requireUser } from "@/lib/dal";
import { getRecipe } from "@/lib/recipes";
import { RecipeDeleteButton } from "@/components/recipe-delete-button";
import { RecipeForm } from "@/components/recipe-form";
import { Page, PageHeader } from "@/components/page";

export default async function EditRecipePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(`/recipes/${id}/edit`);

  const recipe = await getRecipe(id);
  if (!recipe) notFound();

  await requireMember(recipe.groupId);

  return (
    <Page>
      <PageHeader title="Edit recipe" />
      <div className="flex flex-col gap-2.5">
        <RecipeForm groupId={recipe.groupId} recipe={recipe} />
        <RecipeDeleteButton recipeId={recipe.id} />
      </div>
    </Page>
  );
}
