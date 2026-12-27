import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { notFound } from "next/navigation";
import { requireMember, requireUser } from "@/lib/dal";
import { getRecipe } from "@/lib/recipes";
import { itemCountLabel } from "@/lib/recipe-display";
import { BackRowAction } from "@/components/back-bar";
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
      <BackRowAction>
        <Link
          href={`/recipes/${recipe.id}/edit`}
          aria-label="Edit recipe"
          className={buttonVariants({ variant: "quiet", size: "small" })}
        >
          Edit
        </Link>
      </BackRowAction>
      <PageHeader title={recipe.name} detail={itemCountLabel(recipe.items.length)} />

      <ListCard>
        {recipe.items.map((item) => (
          <ListRow key={item.id} title={item.label} />
        ))}
      </ListCard>
    </Page>
  );
}
