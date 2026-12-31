import { offices, saveOffice } from "@/services/directory";
import { requireUser } from "@/lib/session";
import { input, json, handleError } from "@/lib/http";
export async function GET() {
  try {
    await requireUser("catalog.read");

    return json(await offices());
  } catch (e) {
    return handleError(e);
  }
}
export async function POST(req: Request) {
  try {
    const user = await requireUser("catalog.manage");

    const body = await input(req);
    return json(await saveOffice(user, body), 201);
  } catch (e) {
    return handleError(e);
  }
}
