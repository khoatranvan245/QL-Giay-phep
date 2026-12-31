import { pageUser } from "@/lib/session";
import Shell from "@/components/windows/Shell";
import Content from "@/components/windows/users";

export default async function Page() {
  const user = await pageUser("user.manage");

  return (
    <Shell user={user}>
      <Content />
    </Shell>
  );
}
