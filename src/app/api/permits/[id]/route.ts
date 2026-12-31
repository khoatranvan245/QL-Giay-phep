import { requireUser } from "@/lib/session";
import { json, handleError, input } from "@/lib/http";
import { getPermit } from "@/services/permit-queries";
import { savePermit } from "@/services/permits";
export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser("permit.read");
    const { id } = await ctx.params;

    return json(await getPermit(id), 200);
  } catch (e) {
    return handleError(e);
  }
}
export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const u = await requireUser("permit.write");
    const { id } = await ctx.params;
    const b = await input(req);
    return json(await savePermit(u, b, id), 200);
  } catch (e) {
    return handleError(e);
  }
}
