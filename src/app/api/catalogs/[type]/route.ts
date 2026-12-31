import { requireUser } from "@/lib/session";
import { json, handleError, input } from "@/lib/http";
import { entries, saveEntry, catalogType } from "@/services/catalogs";
export async function GET(
  req: Request,
  ctx: { params: Promise<{ type: string }> },
) {
  try {
    await requireUser("catalog.read");
    const { type } = await ctx.params;

    return json(
      await entries(catalogType(type), new URL(req.url).searchParams),
      200,
    );
  } catch (e) {
    return handleError(e);
  }
}
export async function POST(
  req: Request,
  ctx: { params: Promise<{ type: string }> },
) {
  try {
    const u = await requireUser("catalog.read");
    const { type } = await ctx.params;
    const b = await input(req);
    return json(await saveEntry(catalogType(type), b, u), 201);
  } catch (e) {
    return handleError(e);
  }
}
