import { account, saveAccount } from "@/services/users";
import { requireUser } from "@/lib/session";
import { input, json, handleError } from "@/lib/http";
export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser("user.manage");
    const { id } = await ctx.params;

    return json(await account(id));
  } catch (e) {
    return handleError(e);
  }
}
export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser("user.manage");
    const { id } = await ctx.params;
    const body = await input(req);
    return json(await saveAccount(user, body, id));
  } catch (e) {
    return handleError(e);
  }
}
