import { manageAccess } from "@/services/users";
import { requireUser } from "@/lib/session";
import { input, json, handleError } from "@/lib/http";
export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser("user.manage");
    const { id } = await ctx.params;
    const body = await input(req);
    return json(await manageAccess(user, id, "unlock", body));
  } catch (e) {
    return handleError(e);
  }
}
