import { pageUser } from "@/lib/session";
import Shell from "@/components/windows/Shell";
import Content from "@/components/windows/alerts";

export default async function Page() {
  const user = await pageUser("alert.read");

  return (
    <Shell user={user}>
      <Content />
    </Shell>
  );
}
