import { authenticate } from "@/services/auth";
import { handleError, input, json } from "@/lib/http";
import { cookieName, options } from "@/lib/session";

export async function POST(req: Request) {
  try {
    const { username, password } = await input(req);
    const result = await authenticate(username, password);
    const response = json({
      ok: true,
      mustChangePassword: result.mustChangePassword,
    });
    response.cookies.set(cookieName, result.jwt, options);
    return response;
  } catch (e) {
    return handleError(e);
  }
}
