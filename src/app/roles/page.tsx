import { pageUser } from "@/lib/session";
import Shell from "@/components/windows/Shell";
import Content from "@/components/windows/roles";

export default async function Page() {
  const user = await pageUser("role.view");

  return (
    <Shell user={user}>
      <Content />
    </Shell>
  );
}
