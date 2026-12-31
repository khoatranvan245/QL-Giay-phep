import { redirect } from "next/navigation";
import { session } from "@/lib/session";
import Login from "@/components/windows/login";
export default async function Page() {
  const u = await session();
  if (u) redirect(u.mustChangePassword ? "/change-password" : "/dashboard");
  return <Login />;
}
