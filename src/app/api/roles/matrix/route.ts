import { matrix } from "@/services/directory";
import { requireUser } from "@/lib/session";
import { json, handleError } from "@/lib/http";
export async function GET() {
  try {
    await requireUser("role.view");

    return json(await matrix());
  } catch (e) {
    return handleError(e);
  }
}
