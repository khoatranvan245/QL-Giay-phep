import { createClient } from "@supabase/supabase-js";

export const buckets = {
  staging: "gp-upload-temp",
  permits: process.env.SUPABASE_BUCKET_PERMITS || "permit-files",
  inspections: process.env.SUPABASE_BUCKET_INSPECTIONS || "inspection-files",
};
export function storage() {
  const url = process.env.SUPABASE_URL,
    key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url))
    throw Error("Thiếu cấu hình Supabase Storage");
  const db = new URL(process.env.DATABASE_URL);
  const ref = db.hostname.endsWith(".pooler.supabase.com")
    ? db.username.split(".")[1]
    : db.hostname.split(".")[0];
  if (new URL(url).hostname !== ref + ".supabase.co")
    throw Error("Storage và PostgreSQL phải cùng dự án");
  if (new Set(Object.values(buckets)).size !== 3)
    throw Error("Cần ba bucket riêng");
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  }).storage;
}
