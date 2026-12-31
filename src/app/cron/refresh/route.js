import { cleanupStaged } from "@/lib/staged-uploads";
import { timingSafeEqual } from "node:crypto";
import { refreshAlerts } from "@/services/operations/runtime.js";
import { json, handleError } from "@/lib/http";
export const dynamic = "force-dynamic";
export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  const actual = Buffer.from(request.headers.get("authorization") || "");
  const expected = Buffer.from("Bearer " + secret);
  if (
    !secret ||
    secret.length < 20 ||
    actual.length !== expected.length ||
    !timingSafeEqual(actual, expected)
  )
    return json({ message: "Không có quyền." }, 401);
  try {
    await refreshAlerts();
    await cleanupStaged();
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
