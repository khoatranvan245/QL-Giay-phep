import { pageUser } from "@/lib/session";
import Shell from "@/components/windows/Shell";
import Content from "@/components/windows/permits-import";

export default async function Page() {
  const user = await pageUser("permit.import");

  return (
    <Shell user={user}>
      <Content />
    </Shell>
  );
}
