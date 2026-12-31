import { requireUser, cookieName, options } from "@/lib/session";
import { input, handleError, json } from "@/lib/http";
import { changePassword } from "@/services/auth";
export async function POST(req: Request) {
  try {
    const user = await requireUser(undefined, true);
    const jwt = await changePassword(user, await input(req));
    const res = json({ ok: true });
    res.cookies.set(cookieName, jwt, options);
    return res;
  } catch (e) {
    return handleError(e);
  }
}
