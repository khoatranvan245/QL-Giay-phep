import { pageUser } from "@/lib/session";
import Shell from "@/components/windows/Shell";
import Content from "@/components/windows/requests";

export default async function Page() {
  const user = await pageUser("permit.read");

  return (
    <Shell user={user}>
      <Content />
    </Shell>
  );
}
