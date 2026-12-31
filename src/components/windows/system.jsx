"use client";
// Phục dựng từ mô-đun 1189 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import { request, formatTime } from "./shared/api.js";
import { Message } from "./shared/ui.js";
function c() {
  var e;
  let [s, t] = (0, React.useState)(null),
    [c, r] = (0, React.useState)(null),
    [d, o] = (0, React.useState)(""),
    [h, u] = (0, React.useState)(""),
    m = (0, React.useCallback)(() => {
      ((0, request)("/system/status")
        .then(t)
        .catch((e) => o(e.message)),
        (0, request)("/system/notifications")
          .then(r)
          .catch(() => {}));
    }, []);
  async function x() {
    (o(""), u(""));
    try {
      let e = await (0, request)("/system/notifications/run", {
        method: "POST",
      });
      (u(
        "Đã gửi "
          .concat(e.sent, " thư, lỗi ")
          .concat(e.failed, ", bỏ qua ")
          .concat(e.skipped, " (không có cảnh báo)"),
      ),
        m());
    } catch (e) {
      o(e.message);
    }
  }
  if (
    ((0, React.useEffect)(() => {
      m();
    }, [m]),
    !s)
  )
    return d
      ? (0, JSX.jsx)("div", { className: "alert error", children: d })
      : (0, JSX.jsx)("p", { className: "sub", children: "Đang tải…" });
  let g = s.backup;
  return (0, JSX.jsxs)(JSX.Fragment, {
    children: [
      (0, JSX.jsx)("div", {
        className: "page-head",
        children: (0, JSX.jsxs)("div", {
          children: [
            (0, JSX.jsx)("h1", { children: "Tình trạng hệ thống" }),
            (0, JSX.jsx)("p", {
              className: "sub",
              children:
                "Dành cho quản trị: sao lưu tự động, thông báo email, dung lượng dữ liệu.",
            }),
          ],
        }),
      }),
      (0, JSX.jsx)(Message, { error: d, ok: h }),
      (0, JSX.jsxs)("div", {
        className: "alert ".concat(
          (null == g ? void 0 : g.problem) ? "error" : "success",
        ),
        role: "status",
        children: [
          (0, JSX.jsx)("strong", { children: "Sao lưu tự động:" }),
          " ",
          null != (e = null == g ? void 0 : g.problem) ? e : "Bình thường",
          (null == g ? void 0 : g.at) &&
            (0, JSX.jsxs)("div", {
              className: "sub",
              style: { color: "inherit" },
              children: [
                "Lần gần nhất: ",
                (0, formatTime)(g.at),
                " (",
                g.ageHours,
                " giờ trước) – ",
                g.message,
              ],
            }),
        ],
      }),
      (0, JSX.jsxs)("div", {
        className: "stats",
        children: [
          (0, JSX.jsxs)("div", {
            className: "stat",
            children: [
              (0, JSX.jsx)("div", { className: "n", children: s.permits }),
              (0, JSX.jsx)("div", {
                className: "l",
                children: "Giấy phép đang quản lý",
              }),
            ],
          }),
          (0, JSX.jsxs)("div", {
            className: "stat",
            children: [
              (0, JSX.jsx)("div", { className: "n", children: s.activeUsers }),
              (0, JSX.jsx)("div", {
                className: "l",
                children: "Tài khoản đang hoạt động",
              }),
            ],
          }),
          (0, JSX.jsxs)("div", {
            className: "stat",
            children: [
              (0, JSX.jsxs)("div", {
                className: "n",
                children: [(s.dbBytes / 1048576).toFixed(1), " MB"],
              }),
              (0, JSX.jsx)("div", {
                className: "l",
                children: "Dung lượng cơ sở dữ liệu",
              }),
            ],
          }),
          (0, JSX.jsxs)("div", {
            className: "stat",
            children: [
              (0, JSX.jsxs)("div", {
                className: "n",
                style: { fontSize: "1.2rem" },
                children: [s.alertThresholds.join(" / "), " ngày"],
              }),
              (0, JSX.jsx)("div", {
                className: "l",
                children: "Mốc cảnh báo thời hạn (đổi ở trang Cảnh báo)",
              }),
            ],
          }),
        ],
      }),
      (0, JSX.jsxs)("div", {
        className: "card table-wrap",
        children: [
          (0, JSX.jsxs)("div", {
            className: "page-head",
            style: { marginBottom: ".5rem" },
            children: [
              (0, JSX.jsx)("h2", {
                style: { margin: 0 },
                children: "Thông báo email hằng ngày",
              }),
              s.emailEnabled &&
                (0, JSX.jsx)("button", {
                  onClick: x,
                  children: "Gửi thử ngay",
                }),
            ],
          }),
          s.emailEnabled
            ? (null == c ? void 0 : c.log.length)
              ? (0, JSX.jsxs)("table", {
                  children: [
                    (0, JSX.jsx)("thead", {
                      children: (0, JSX.jsxs)("tr", {
                        children: [
                          (0, JSX.jsx)("th", { children: "Thời điểm" }),
                          (0, JSX.jsx)("th", { children: "Người nhận" }),
                          (0, JSX.jsx)("th", { children: "Tiêu đề" }),
                          (0, JSX.jsx)("th", { children: "Kết quả" }),
                        ],
                      }),
                    }),
                    (0, JSX.jsx)("tbody", {
                      children: c.log.slice(0, 30).map((e) =>
                        (0, JSX.jsxs)(
                          "tr",
                          {
                            children: [
                              (0, JSX.jsx)("td", {
                                children: (0, formatTime)(e.at),
                              }),
                              (0, JSX.jsx)("td", { children: e.recipient }),
                              (0, JSX.jsx)("td", { children: e.subject }),
                              (0, JSX.jsxs)("td", {
                                children: [
                                  (0, JSX.jsx)("span", {
                                    className: "badge ".concat(
                                      "SENT" === e.status ? "ok" : "bad",
                                    ),
                                    children:
                                      "SENT" === e.status ? "Đã gửi" : "Lỗi",
                                  }),
                                  e.error &&
                                    (0, JSX.jsx)("div", {
                                      className: "sub",
                                      children: e.error,
                                    }),
                                ],
                              }),
                            ],
                          },
                          e.id,
                        ),
                      ),
                    }),
                  ],
                })
              : (0, JSX.jsx)("p", {
                  className: "sub",
                  children: "Chưa gửi thư nào.",
                })
            : (0, JSX.jsx)("p", {
                className: "sub",
                children:
                  "Chưa cấu hình máy chủ thư (SMTP). Cảnh báo vẫn hiện trong hệ thống. Cấu hình theo tài liệu quản trị để gửi email cho từng đơn vị.",
              }),
        ],
      }),
    ],
  });
}
export { c as default };
