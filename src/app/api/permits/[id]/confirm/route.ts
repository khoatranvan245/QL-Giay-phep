import { requireUser } from "@/lib/session";
import { json, handleError, input } from "@/lib/http";
import { change } from "@/services/permits";
export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const u = await requireUser("permit.confirm");
    const { id } = await ctx.params;
    const b = await input(req);
    return json(await change(id, "confirm", u, b), 200);
  } catch (e) {
    return handleError(e);
  }
}
