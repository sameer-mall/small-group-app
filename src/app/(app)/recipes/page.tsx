import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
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
      <PageHeader
        title="Recipes"
        action={
          <Link
            href="/recipes/new"
            aria-label="Add a recipe"
            className={buttonVariants({ size: "small" })}
          >
            <Plus aria-hidden />
            Add
          </Link>
        }
      />

      {recipes.length === 0 ? (
        <p className="bg-card rounded-card shadow-card text-muted-foreground text-detail p-6 text-center">
          No recipes yet
        </p>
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
    </Page>
  );
}
