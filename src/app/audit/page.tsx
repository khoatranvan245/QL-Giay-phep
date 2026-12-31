import { pageUser } from "@/lib/session";
import Shell from "@/components/windows/Shell";
import Content from "@/components/windows/audit";

export default async function Page() {
  const user = await pageUser("audit.view");

  return (
    <Shell user={user}>
      <Content />
    </Shell>
  );
}
