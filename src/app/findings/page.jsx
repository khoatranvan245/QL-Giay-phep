import { pageUser } from "@/lib/session";
import Shell from "@/components/windows/Shell";
import Content from "@/components/windows/findings";

export default async function Page() {
  const user = await pageUser("inspection.read");

  return (
    <Shell user={user}>
      <Content />
    </Shell>
  );
}
