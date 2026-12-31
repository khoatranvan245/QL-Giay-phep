import env from "@next/env";
env.loadEnvConfig(process.cwd(), true);
const { storage, buckets } = await import("../src/lib/storage.mjs");
const api = storage();
const { data: existing, error } = await api.listBuckets();
if (error) throw Error("Không thể kiểm tra bucket. Kiểm tra khóa server.");
for (const name of Object.values(buckets)) {
  const bucket = existing.find((b) => b.name === name);
  if (bucket?.public) throw Error("Phát hiện bucket công khai: " + name);
  if (!bucket) {
    const { error } = await api.createBucket(name, {
      public: false,
      fileSizeLimit: 20 * 1024 * 1024,
      allowedMimeTypes:
        name === buckets.staging
          ? ["application/octet-stream"]
          : ["application/pdf", "image/png", "image/jpeg", "image/webp"],
    });
    if (error) throw Error("Tạo bucket thất bại: " + name);
  }
  const { data, error: check } = await api.getBucket(name);
  if (check || data?.public !== false)
    throw Error("Không xác nhận được bucket riêng tư " + name);
  console.log(name, "private");
}
