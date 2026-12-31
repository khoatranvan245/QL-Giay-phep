"use client";
// Phục dựng từ mô-đun 7621 của bản Windows. Tên biến cục bộ đã rút gọn.

class n extends Error {
  constructor(e, t, a) {
    (super(t), (this.status = e), (this.code = a));
  }
}
async function s(e) {
  var t, a, s;
  let r = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {},
    o = await fetch("/api" + e, {
      method: null != (t = r.method) ? t : "GET",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
      body:
        r.method && r.method !== "GET"
          ? JSON.stringify(r.body ?? {})
          : undefined,
      credentials: "same-origin",
    }),
    i = null;
  try {
    i = await o.json();
  } catch (e) {}
  if (o.status === 401 && e !== "/auth/login") location.replace("/login");
  if (i?.code === "MUST_CHANGE_PASSWORD") location.replace("/change-password");
  if (!o.ok) {
    let e = Array.isArray(null == i ? void 0 : i.message)
      ? i.message[0]
      : null == i
        ? void 0
        : i.message;
    throw new n(
      o.status,
      e || "Có lỗi xảy ra, vui lòng thử lại",
      null != (s = null == i ? void 0 : i.code)
        ? s
        : null == i || null == (a = i.message)
          ? void 0
          : a.code,
    );
  }
  return i;
}
let r = (e) => (e ? new Date(e).toLocaleString("vi-VN") : "");
async function uploadFile(path, options) {
  const file = options.body;
  if (file.size > 20 * 1024 * 1024) throw new n(413, "Tệp vượt quá 20 MiB");
  if (file.size > 4 * 1024 * 1024) {
    const prep = await fetch("/uploads/prepare", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: JSON.stringify({ path: path.split("?")[0], size: file.size }),
    });
    const info = await prep.json();
    if (!prep.ok)
      throw new n(prep.status, info.message || "Không thể chuẩn bị tải tệp");
    if (!info.local) {
      const sent = await fetch(info.url, {
        method: "PUT",
        credentials: "omit",
        headers: {
          "Content-Type": "application/octet-stream",
          "x-upsert": "false",
        },
        body: file,
      });
      if (!sent.ok)
        throw new n(sent.status, "Không thể chuyển tệp lên Storage");
      options.headers["X-Staged-Id"] = info.id;
      options.body = "{}";
    }
  }
  return fetch(path, options);
}
async function o(e, t) {
  let a = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {},
    s = new URLSearchParams(a).toString(),
    r = await uploadFile(
      "/api" + e + (s ? (e.includes("?") ? "&" : "?") + s : ""),
      {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": t.type || "application/octet-stream",
          "X-Requested-With": "XMLHttpRequest",
          "X-File-Name": encodeURIComponent(t.name),
        },
        body: t,
      },
    ),
    o = null;
  try {
    o = await r.json();
  } catch (e) {}
  if (!r.ok)
    throw new n(
      r.status,
      (Array.isArray(null == o ? void 0 : o.message)
        ? o.message[0]
        : null == o
          ? void 0
          : o.message) || "Không tải được tệp",
    );
  return o;
}
async function i(e, t) {
  var a, s;
  let r = await uploadFile("/api" + e, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": t.type || "application/octet-stream",
      "X-Requested-With": "XMLHttpRequest",
      "X-File-Name": encodeURIComponent(t.name),
    },
    body: t,
  });
  if (!r.ok) {
    let e = null;
    try {
      e = await r.json();
    } catch (e) {}
    throw new n(
      r.status,
      (null == e ? void 0 : e.message) || "Không tạo được tệp",
    );
  }
  let o = /filename="([^"]+)"/.exec(
    null != (a = r.headers.get("content-disposition")) ? a : "",
  );
  return {
    blob: await r.blob(),
    name: null != (s = null == o ? void 0 : o[1]) ? s : "ket-qua.xlsx",
  };
}
function l(e, t) {
  let a = document.createElement("a");
  ((a.href = URL.createObjectURL(e)),
    (a.download = t),
    document.body.appendChild(a),
    a.click(),
    a.remove(),
    setTimeout(() => URL.revokeObjectURL(a.href), 2e3));
}
export {
  s as request,
  l as saveFile,
  i as uploadForReport,
  o as upload,
  r as formatTime,
};
