import { randomUUID } from "node:crypto";
import { requireUser } from "@/lib/session";
import { input, json, ApiError, handleError } from "@/lib/http";
import { storage, buckets } from "@/lib/storage.mjs";
import { sampleData } from "@/lib/data-mode";

export async function POST(req) {
  try {
    const { path, size } = await input(req);
    const rule = [
      [/^\/api\/permits\/[0-9a-f-]{36}\/files$/i, "permit.write"],
      [/^\/api\/inspections\/[0-9a-f-]{36}\/files$/i, "inspection.write"],
      [/^\/api\/permits\/import\/(preview|commit|report)$/, "permit.import"],
      [/^\/api\/catalogs\/import\/(preview|commit)$/, "catalog.manage"],
    ].find(([pattern]) => typeof path === "string" && pattern.test(path));
    if (!rule) throw new ApiError(400, "Đường dẫn tải lên không hợp lệ.");
    const user = await requireUser(rule[1]);
    if (!Number.isInteger(size) || size <= 0 || size > 20 * 1024 * 1024)
      throw new ApiError(413, "Kích thước tệp không hợp lệ.");
    if (sampleData || (process.env.GP_TEST === "1" && !process.env.VERCEL))
      return json({ local: true });
    const id = randomUUID();
    const { data, error } = await storage()
      .from(buckets.staging)
      .createSignedUploadUrl(user.id + "-" + id);
    if (error) throw new ApiError(502, "Không thể cấp quyền tải tệp.");
    return json({ id, url: data.signedUrl });
  } catch (error) {
    return handleError(error);
  }
}
