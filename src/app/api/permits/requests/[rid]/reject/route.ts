import { requireUser } from "@/lib/session";
import { json, handleError, input } from "@/lib/http";
import { decide } from "@/services/permits";
export async function POST(
  req: Request,
  ctx: { params: Promise<{ rid: string }> },
) {
  try {
    const u = await requireUser("permit.confirm");
    const { rid } = await ctx.params;
    const b = await input(req);
    return json(await decide(rid, false, u, b), 200);
  } catch (e) {
    return handleError(e);
  }
}
