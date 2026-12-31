import { pageUser } from "@/lib/session";
import Shell from "@/components/windows/Shell";
import Content from "@/components/windows/system";

export default async function Page() {
  const user = await pageUser("system.config");

  return (
    <Shell user={user}>
      <Content />
    </Shell>
  );
}
