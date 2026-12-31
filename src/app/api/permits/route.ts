import { requireUser } from "@/lib/session";
import { json, handleError, input } from "@/lib/http";
import { list } from "@/services/permit-queries";
import { savePermit } from "@/services/permits";
export async function GET(req: Request) {
  try {
    await requireUser("permit.read");

    return json(await list(new URL(req.url).searchParams), 200);
  } catch (e) {
    return handleError(e);
  }
}
export async function POST(req: Request) {
  try {
    const u = await requireUser("permit.write");

    const b = await input(req);
    return json(await savePermit(u, b), 201);
  } catch (e) {
    return handleError(e);
  }
}
