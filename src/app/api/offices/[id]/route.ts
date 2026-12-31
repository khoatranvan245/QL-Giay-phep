import { saveOffice } from "@/services/directory";
import { requireUser } from "@/lib/session";
import { input, json, handleError } from "@/lib/http";
export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser("catalog.manage");
    const { id } = await ctx.params;
    const body = await input(req);
    return json(await saveOffice(user, body, id));
  } catch (e) {
    return handleError(e);
  }
}
