import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getSession, requireMember, requireUser, resolveActiveGroup } from "@/lib/dal";
import { listRecipes } from "@/lib/recipes";
import { itemCountLabel } from "@/lib/recipe-display";
import { ListCard, ListLink } from "@/components/list-card";
import { Page, PageHeader } from "@/components/page";

export default async function RecipesPage() {
  await requireUser();
  const session = await getSession();
  const organizations = await auth.api.listOrganizations({ headers: await headers() });

  if (organizations.length === 0) {
    redirect("/");
  }

  const activeGroup = await resolveActiveGroup(
    session?.session.activeOrganizationId,
    organizations,
  );
  await requireMember(activeGroup.id);

  const recipes = await listRecipes(activeGroup.id);

  return (
    <Page>
      <PageHeader title="Recipes" />

      {recipes.length === 0 ? (
        <div className="flex flex-col gap-2 py-8 text-center">
          <p className="font-serif text-xl font-semibold">No recipes yet</p>
          <p className="text-muted-foreground text-sm">
            Save a meal your group makes often, then use it to plan a week.
          </p>
        </div>
      ) : (
        <ListCard>
          {recipes.map((recipe) => (
            <ListLink
              key={recipe.id}
              href={`/recipes/${recipe.id}`}
              title={recipe.name}
              detail={itemCountLabel(recipe.itemCount)}
              serif
            />
          ))}
        </ListCard>
      )}

      <Link
        href="/recipes/new"
        className={buttonVariants()}
      >
        Add a recipe
      </Link>
    </Page>
  );
}
