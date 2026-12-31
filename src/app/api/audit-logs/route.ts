import { logs } from "@/services/directory";
import { requireUser } from "@/lib/session";
import { json, handleError } from "@/lib/http";
export async function GET(req: Request) {
  try {
    await requireUser("audit.view");

    return json(await logs(new URL(req.url).searchParams));
  } catch (e) {
    return handleError(e);
  }
}
