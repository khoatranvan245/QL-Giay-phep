import { revokeSession } from "@/services/auth";
import { input, handleError, json } from "@/lib/http";
import { cookieName, options, session } from "@/lib/session";
export async function POST(req: Request) {
  try {
    await input(req);
    const user = await session();
    if (user) await revokeSession(user);
    const res = json({ ok: true });
    res.cookies.set(cookieName, "", { ...options, maxAge: 0 });
    return res;
  } catch (e) {
    return handleError(e);
  }
}
