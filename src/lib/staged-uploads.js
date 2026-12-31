import { storage, buckets } from "./storage.mjs";
import { ApiError } from "./http";
export async function readStaged(id, userId) {
  if (!/^[a-f0-9-]{36}$/.test(id))
    throw new ApiError(400, "Mã tệp không hợp lệ");
  const key = userId + "-" + id;
  const temp = storage().from(buckets.staging);
  const { data, error } = await temp.download(key);
  if (error || !data) throw new ApiError(404, "Không tìm thấy tệp tạm.");
  try {
    if (!data.size || data.size > 20 * 1024 * 1024)
      throw new ApiError(413, "Kích thước tệp không hợp lệ");
    return Buffer.from(await data.arrayBuffer());
  } finally {
    const { error } = await temp.remove([key]);
    if (error) console.error("Temporary upload cleanup failed");
  }
}
export async function cleanupStaged() {
  if (!process.env.SUPABASE_SECRET_KEY || process.env.GP_TEST === "1") return;
  const temp = storage().from(buckets.staging);
  const { data, error } = await temp.list("", {
    limit: 1000,
    sortBy: { column: "created_at", order: "asc" },
  });
  if (error) throw Error("List temporary files failed");
  const keys = data
    .filter(
      (item) =>
        /^[a-f0-9-]{73}$/.test(item.name) &&
        Date.parse(item.created_at) < Date.now() - 3 * 3600000,
    )
    .map((item) => item.name);
  if (keys.length && (await temp.remove(keys)).error)
    throw Error("Temporary cleanup failed");
}
