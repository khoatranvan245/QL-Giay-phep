import { pageUser } from "@/lib/session";
import Shell from "@/components/windows/Shell";
import Content from "@/components/windows/dashboard";
import { redirect } from "next/navigation";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await pageUser("report.view");
  const q = await searchParams;
  if (typeof q.permitId === "string" && /^[a-f0-9-]{36}$/i.test(q.permitId))
    redirect("/permits/" + q.permitId);
  const filters = new URLSearchParams();
  for (const k of [
    "status",
    "issuerType",
    "unconfirmed",
    "noInspection",
    "openFindings",
    "anyFindings",
  ])
    if (typeof q[k] === "string") filters.set(k, q[k]);
  if (filters.size) redirect("/permits?" + filters);
  return (
    <Shell user={user}>
      <Content />
    </Shell>
  );
}
