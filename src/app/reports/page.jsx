import { pageUser } from "@/lib/session";
import Shell from "@/components/windows/Shell";
import Content from "@/components/windows/reports";

export default async function Page() {
  const user = await pageUser("report.view");

  return (
    <Shell user={user}>
      <Content />
    </Shell>
  );
}
