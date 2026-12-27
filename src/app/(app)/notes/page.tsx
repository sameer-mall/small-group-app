import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getSession, requireUser, resolveActiveGroup } from "@/lib/dal";
import { listMyNotes } from "@/lib/notes";
import { NoteList } from "@/components/note-list";
import { OnlyYou } from "@/components/only-you";
import { Page, PageHeader } from "@/components/page";

export default async function NotesPage() {
  const user = await requireUser();
  const session = await getSession();
  const organizations = await auth.api.listOrganizations({ headers: await headers() });

  if (organizations.length === 0) {
    redirect("/");
  }

  const activeGroup = await resolveActiveGroup(
    session?.session.activeOrganizationId,
    organizations,
  );
  const notes = await listMyNotes(user.id, activeGroup.id);

  return (
    <Page>
      <PageHeader title="Notes" action={<div className="flex h-9 items-center"><OnlyYou /></div>} />
      {notes.length === 0 ? (
        <div className="flex flex-col gap-2 py-8 text-center">
          <p className="font-serif text-xl font-semibold">No notes yet</p>
          <p className="text-muted-foreground text-sm">Write one on any meeting.</p>
        </div>
      ) : (
        <NoteList notes={notes} />
      )}
    </Page>
  );
}
