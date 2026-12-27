import { Page, PageHeader } from "@/components/page";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { createGroupAction } from "./actions";

export default function CreateGroupPage() {
  return (
    <Page className="max-w-md">
      <PageHeader title="Create a group" detail="You can invite people once it's created." />
      <form action={createGroupAction} className="flex flex-col gap-3.5">
        <TextField id="name" label="Group name" name="name" required placeholder="Thursday night group" />
        <Button type="submit">Create group</Button>
      </form>
    </Page>
  );
}
