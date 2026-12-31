import { pageUser } from "@/lib/session";
import Shell from "@/components/windows/Shell";
import Content from "@/components/windows/offices";

export default async function Page() {
  const user = await pageUser("catalog.read");

  return (
    <Shell user={user}>
      <Content />
    </Shell>
  );
}
