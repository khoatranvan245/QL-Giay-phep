import { pageUser } from "@/lib/session";
import Shell from "@/components/windows/Shell";
import Content from "@/components/windows/permits-id-edit";

export default async function Page() {
  const user = await pageUser("permit.write");

  return (
    <Shell user={user}>
      <Content />
    </Shell>
  );
}
