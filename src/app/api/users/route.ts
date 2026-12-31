import { accounts, saveAccount } from "@/services/users";
import { requireUser } from "@/lib/session";
import { input, json, handleError } from "@/lib/http";
export async function GET(req: Request) {
  try {
    await requireUser("user.manage");

    return json(await accounts(new URL(req.url).searchParams));
  } catch (e) {
    return handleError(e);
  }
}
export async function POST(req: Request) {
  try {
    const user = await requireUser("user.manage");

    const body = await input(req);
    return json(await saveAccount(user, body), 201);
  } catch (e) {
    return handleError(e);
  }
}
