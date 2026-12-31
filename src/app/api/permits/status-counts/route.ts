import { requireUser } from "@/lib/session";
import { json, handleError } from "@/lib/http";
import { counts } from "@/services/permit-queries";
export async function GET(req: Request) {
  try {
    await requireUser("permit.read");

    return json(await counts(), 200);
  } catch (e) {
    return handleError(e);
  }
}
