export async function api<T = unknown>(
  url: string,
  body?: object,
  method?: "POST" | "PATCH",
): Promise<T> {
  const res = await fetch("/api/" + url, {
    method: method ?? (body ? "POST" : "GET"),
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401 && url !== "auth/login") {
    location.replace("/login");
    throw Error("Phiên đã hết hạn.");
  }
  const result = await res.json();
  if (result.code === "MUST_CHANGE_PASSWORD")
    location.replace("/change-password");
  if (!res.ok) throw Error(result.message || "Không thực hiện được yêu cầu.");
  return result;
}
export function errorText(e: unknown) {
  return e instanceof Error ? e.message : "Không kết nối được máy chủ.";
}
