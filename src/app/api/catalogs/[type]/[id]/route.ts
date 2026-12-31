import { requireUser } from "@/lib/session";
import { json, handleError, input } from "@/lib/http";
import { saveEntry, catalogType } from "@/services/catalogs";
export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ type: string; id: string }> },
) {
  try {
    const u = await requireUser("catalog.manage");
    const { type, id } = await ctx.params;
    const b = await input(req);
    return json(await saveEntry(catalogType(type), b, u, id), 200);
  } catch (e) {
    return handleError(e);
  }
}
