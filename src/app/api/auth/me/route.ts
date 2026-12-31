import { requireUser } from "@/lib/session";
import { handleError, json } from "@/lib/http";
export async function GET() {
  try {
    const { sid: _private, ...profile } = await requireUser(undefined, true);
    return json(profile);
  } catch (e) {
    return handleError(e);
  }
}
