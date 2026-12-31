import { pageUser } from "@/lib/session";
import Shell from "@/components/windows/Shell";
import Content from "@/components/windows/change-password";

export default async function Page() {
  const user = await pageUser(undefined, true);

  return (
    <Shell user={user}>
      <Content />
    </Shell>
  );
}
