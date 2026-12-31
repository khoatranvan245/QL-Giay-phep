import { redirect } from "next/navigation";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  redirect(
    "/catalogs/" +
      (type &&
      ["routes", "organizations", "authorities", "jurisdictions"].includes(type)
        ? type
        : "routes"),
  );
}
