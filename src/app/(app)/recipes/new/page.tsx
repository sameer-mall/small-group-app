import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getSession, requireMember, requireUser, resolveActiveGroup } from "@/lib/dal";
import { RecipeForm } from "@/components/recipe-form";
import { Page, PageHeader } from "@/components/page";

export default async function NewRecipePage() {
  await requireUser("/recipes/new");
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

  return (
    <Page>
      <PageHeader title="Add a recipe" />
      <RecipeForm groupId={activeGroup.id} />
    </Page>
  );
}
