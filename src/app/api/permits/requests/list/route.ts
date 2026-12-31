import { requireUser } from "@/lib/session";
import { json, handleError } from "@/lib/http";
import { requests } from "@/services/permit-queries";
export async function GET(req: Request) {
  try {
    const u = await requireUser("permit.read");

    return json(await requests(new URL(req.url).searchParams, u), 200);
  } catch (e) {
    return handleError(e);
  }
}
