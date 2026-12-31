import { pageUser } from "@/lib/session";
import Shell from "@/components/windows/Shell";
import Content from "@/components/windows/inspections-new";

export default async function Page() {
  const user = await pageUser("inspection.write");

  return (
    <Shell user={user}>
      <Content />
    </Shell>
  );
}
