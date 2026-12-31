import env from "@next/env";
import { randomUUID, createHash } from "node:crypto";
import assert from "node:assert/strict";
env.loadEnvConfig(process.cwd(), true);
const { buckets, storage } = await import("../src/lib/storage.mjs");
const api = storage();
const hash = (b) => createHash("sha256").update(b).digest("hex");
for (const name of Object.values(buckets)) {
  const { data: bucket, error } = await api.getBucket(name);
  assert.ok(!error && bucket?.public === false, "Bucket must be private");
  const stage = name === buckets.staging;
  const path = stage
    ? randomUUID() + "-" + randomUUID()
    : "check/" + randomUUID();
  const file = stage
    ? Buffer.alloc(5 * 1024 * 1024, 42)
    : Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
        "base64",
      );
  const client = api.from(name);
  try {
    if (stage) {
      const { data, error } = await client.createSignedUploadUrl(path);
      assert.ok(!error && data.signedUrl, "Signed URL failed");
      const res = await fetch(data.signedUrl, {
        method: "PUT",
        headers: {
          "Content-Type": "application/octet-stream",
          "x-upsert": "false",
        },
        body: file,
      });
      assert.equal(res.ok, true, "Signed upload status " + res.status);
    } else {
      const result = await client.upload(path, file, {
        contentType: "image/png",
        upsert: false,
      });
      assert.ok(!result.error, "Upload failed");
    }
    const downloaded = await client.download(path);
    assert.ok(!downloaded.error, "Download failed");
    assert.equal(
      hash(Buffer.from(await downloaded.data.arrayBuffer())),
      hash(file),
    );
    const res = await fetch(client.getPublicUrl(path).data.publicUrl);
    assert.ok(!res.ok, "Public download must fail");
  } finally {
    const deleted = await client.remove([path]);
    assert.ok(!deleted.error, "Cleanup failed");
  }
  assert.ok((await client.download(path)).error, "File still exists");
  console.log(name, file.length, "bytes: private, round trip and cleanup OK");
}
