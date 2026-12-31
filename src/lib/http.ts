import { NextResponse } from "next/server";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}
export function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export function handleError(e: unknown) {
  if (e instanceof ApiError)
    return json({ message: e.message, code: e.code }, e.status);
  console.error(
    "Lỗi xử lý yêu cầu",
    (e as { code?: string })?.code ?? "unknown",
  );
  return json(
    {
      message:
        "Dịch vụ tạm thời chưa sẵn sàng. Hãy kiểm tra kết nối cơ sở dữ liệu.",
    },
    503,
  );
}
export function checkOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  const localOrigins = ["http://127.0.0.1:3100", "http://localhost:3100"];
  const allowed = process.env.APP_URL
    ? [new URL(process.env.APP_URL).origin]
    : process.env.VERCEL
      ? []
      : localOrigins;
  if (
    req.headers.get("x-requested-with") !== "XMLHttpRequest" ||
    req.headers.get("sec-fetch-site") === "cross-site" ||
    (origin && (!allowed.includes(origin) || new URL(origin).host !== host))
  )
    throw new ApiError(403, "Yêu cầu không hợp lệ.");
}
export async function input(req: Request): Promise<Record<string, unknown>> {
  checkOrigin(req);
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    throw new ApiError(415, "Cần dữ liệu JSON.");
  if (Number(req.headers.get("content-length")) > 65536)
    throw new ApiError(413, "Dữ liệu quá lớn.");
  const body = await req.json().catch(() => null);
  if (!body || Array.isArray(body) || typeof body !== "object")
    throw new ApiError(400, "Dữ liệu không hợp lệ.");
  return body;
}
