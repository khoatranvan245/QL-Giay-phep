"use client";
// Phục dựng từ mô-đun 9848 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import { upload } from "./shared/api.js";
import { Message } from "./shared/ui.js";
let r = {
  routes: "Tuyến đường",
  authorities: "Cơ quan cấp phép",
  jurisdictions: "Địa bàn",
  organizations: "Đơn vị thi công",
};
function c() {
  let e = (0, React.useRef)(null),
    [t, a] = (0, React.useState)(null),
    [c, o] = (0, React.useState)(null),
    [d, h] = (0, React.useState)(""),
    [u, m] = (0, React.useState)(""),
    [p, x] = (0, React.useState)(!1),
    j = c ? Object.values(c).reduce((e, t) => e + t.errors.length, 0) : 0,
    g = c ? Object.values(c).reduce((e, t) => e + t.total, 0) : 0;
  async function v() {
    if (t) {
      (x(!0), h(""), m(""));
      try {
        o(await (0, upload)("/catalogs/import/preview", t));
      } catch (e) {
        h(e.message);
      }
      x(!1);
    }
  }
  async function b() {
    if (t) {
      (x(!0), h(""));
      try {
        let n = await (0, upload)("/catalogs/import/commit", t);
        (m(
          "Đã nhập: " +
            Object.entries(n.imported)
              .map((e) => {
                let [t, a] = e;
                return "".concat(r[t], " ").concat(a);
              })
              .join(", "),
        ),
          o(null),
          a(null),
          e.current && (e.current.value = ""));
      } catch (e) {
        h(e.message);
      }
      x(!1);
    }
  }
  return (0, JSX.jsxs)(JSX.Fragment, {
    children: [
      (0, JSX.jsxs)("div", {
        className: "page-head",
        children: [
          (0, JSX.jsxs)("div", {
            children: [
              (0, JSX.jsx)("h1", { children: "Nhập danh mục từ Excel" }),
              (0, JSX.jsx)("p", {
                className: "sub",
                children:
                  "Nhập hàng loạt tuyến đường, cơ quan cấp phép, địa bàn, đơn vị thi công trước khi nhập giấy phép. Nhập tất cả hoặc không nhập gì.",
              }),
            ],
          }),
          (0, JSX.jsx)("a", {
            className: "btn",
            href: "/api/catalogs/import/template",
            children: "Tải biểu mẫu Excel",
          }),
        ],
      }),
      (0, JSX.jsx)(Message, { error: d, ok: u }),
      (0, JSX.jsxs)("div", {
        className: "card",
        children: [
          (0, JSX.jsx)("label", {
            htmlFor: "cf",
            children: "Chọn tệp Excel (.xlsx)",
          }),
          (0, JSX.jsx)("input", {
            id: "cf",
            ref: e,
            type: "file",
            accept: ".xlsx",
            onChange: (e) => {
              var t, n;
              (a(
                null != (n = null == (t = e.target.files) ? void 0 : t[0])
                  ? n
                  : null,
              ),
                o(null),
                m(""));
            },
          }),
          (0, JSX.jsxs)("div", {
            style: { marginTop: ".75rem", display: "flex", gap: ".5rem" },
            children: [
              (0, JSX.jsx)("button", {
                onClick: v,
                disabled: !t || p,
                children: "1. Kiểm tra tệp",
              }),
              (0, JSX.jsx)("button", {
                className: "primary",
                onClick: b,
                disabled: !t || p || !c || j > 0 || 0 === g,
                children: "2. Nhập vào hệ thống",
              }),
            ],
          }),
        ],
      }),
      c &&
        (0, JSX.jsxs)("div", {
          className: "card table-wrap",
          style: { marginTop: "1rem" },
          children: [
            (0, JSX.jsx)("h2", { children: "Kết quả kiểm tra" }),
            (0, JSX.jsxs)("table", {
              children: [
                (0, JSX.jsx)("thead", {
                  children: (0, JSX.jsxs)("tr", {
                    children: [
                      (0, JSX.jsx)("th", { children: "Danh mục" }),
                      (0, JSX.jsx)("th", { children: "Số dòng" }),
                      (0, JSX.jsx)("th", { children: "Lỗi" }),
                    ],
                  }),
                }),
                (0, JSX.jsx)("tbody", {
                  children: Object.entries(c).map((e) => {
                    let [t, a] = e;
                    return (0, JSX.jsxs)(
                      "tr",
                      {
                        children: [
                          (0, JSX.jsx)("td", { children: r[t] }),
                          (0, JSX.jsx)("td", { children: a.total }),
                          (0, JSX.jsx)("td", {
                            children: a.errors.length
                              ? a.errors
                                  .map((e) =>
                                    "Dòng ".concat(e.row, ": ").concat(e.error),
                                  )
                                  .join("; ")
                              : "–",
                          }),
                        ],
                      },
                      t,
                    );
                  }),
                }),
              ],
            }),
          ],
        }),
    ],
  });
}
export { c as default };
