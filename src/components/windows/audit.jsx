"use client";
// Phục dựng từ mô-đun 3875 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import { request, formatTime } from "./shared/api.js";
function l() {
  let [e, t] = (0, React.useState)(null),
    [n, l] = (0, React.useState)(1),
    [c, r] = (0, React.useState)(""),
    [d, o] = (0, React.useState)("");
  (0, React.useEffect)(() => {
    (0, request)(
      "/audit-logs?page=".concat(n).concat(c ? "&entity=".concat(c) : ""),
    )
      .then(t)
      .catch((e) => o(e.message));
  }, [n, c]);
  let h = e ? Math.max(1, Math.ceil(e.total / e.pageSize)) : 1;
  return (0, JSX.jsxs)(JSX.Fragment, {
    children: [
      (0, JSX.jsx)("div", {
        className: "page-head",
        children: (0, JSX.jsxs)("div", {
          children: [
            (0, JSX.jsx)("h1", { children: "Nhật ký hệ thống" }),
            (0, JSX.jsx)("p", {
              className: "sub",
              children:
                "Ghi lại đăng nhập và mọi thay đổi dữ liệu; không thể sửa hoặc xóa.",
            }),
          ],
        }),
      }),
      d && (0, JSX.jsx)("div", { className: "alert error", children: d }),
      (0, JSX.jsx)("div", {
        className: "toolbar",
        children: (0, JSX.jsxs)("select", {
          "aria-label": "Lọc theo đối tượng",
          value: c,
          onChange: (e) => {
            (l(1), r(e.target.value));
          },
          children: [
            (0, JSX.jsx)("option", { value: "", children: "Tất cả đối tượng" }),
            (0, JSX.jsx)("option", { value: "auth", children: "Đăng nhập" }),
            (0, JSX.jsx)("option", { value: "user", children: "Người dùng" }),
            (0, JSX.jsx)("option", { value: "office", children: "Văn phòng" }),
          ],
        }),
      }),
      (0, JSX.jsxs)("div", {
        className: "table-wrap card",
        style: { padding: 0 },
        children: [
          (0, JSX.jsxs)("table", {
            children: [
              (0, JSX.jsx)("thead", {
                children: (0, JSX.jsxs)("tr", {
                  children: [
                    (0, JSX.jsx)("th", { children: "Thời điểm" }),
                    (0, JSX.jsx)("th", { children: "Người thực hiện" }),
                    (0, JSX.jsx)("th", { children: "Đối tượng" }),
                    (0, JSX.jsx)("th", { children: "Hành động" }),
                    (0, JSX.jsx)("th", { children: "Địa chỉ IP" }),
                  ],
                }),
              }),
              (0, JSX.jsx)("tbody", {
                children:
                  null == e
                    ? void 0
                    : e.items.map((e) => {
                        var t;
                        return (0, JSX.jsxs)(
                          "tr",
                          {
                            children: [
                              (0, JSX.jsx)("td", {
                                children: (0, formatTime)(e.at),
                              }),
                              (0, JSX.jsx)("td", {
                                children: null != (t = e.username) ? t : "–",
                              }),
                              (0, JSX.jsx)("td", { children: e.entity }),
                              (0, JSX.jsx)("td", { children: e.action }),
                              (0, JSX.jsx)("td", { children: e.ip }),
                            ],
                          },
                          e.id,
                        );
                      }),
              }),
            ],
          }),
          e &&
            !e.items.length &&
            (0, JSX.jsx)("div", {
              className: "empty",
              children: "Chưa có nhật ký.",
            }),
        ],
      }),
      (0, JSX.jsxs)("div", {
        className: "pager",
        children: [
          (0, JSX.jsx)("button", {
            disabled: n <= 1,
            onClick: () => l((e) => e - 1),
            children: "Trước",
          }),
          (0, JSX.jsxs)("span", { children: ["Trang ", n, "/", h] }),
          (0, JSX.jsx)("button", {
            disabled: n >= h,
            onClick: () => l((e) => e + 1),
            children: "Sau",
          }),
        ],
      }),
    ],
  });
}
export { l as default };
