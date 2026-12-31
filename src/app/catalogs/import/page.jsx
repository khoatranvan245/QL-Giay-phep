import { pageUser } from "@/lib/session";
import Shell from "@/components/windows/Shell";
import Content from "@/components/windows/catalogs-import";

export default async function Page() {
  const user = await pageUser("catalog.manage");

  return (
    <Shell user={user}>
      <Content />
    </Shell>
  );
}
