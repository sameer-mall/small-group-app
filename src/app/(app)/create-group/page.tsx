import { Page, PageHeader } from "@/components/page";
import { CreateGroupForm } from "./create-group-form";

export default function CreateGroupPage() {
  return (
    <Page className="max-w-md">
      <PageHeader title="Create a group" detail="You can invite people once it's created." />
      <CreateGroupForm />
    </Page>
  );
}
