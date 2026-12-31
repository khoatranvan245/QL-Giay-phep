"use client";
// Phục dựng từ mô-đun 9578 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import { useCurrentUser, hasPermission } from "./shared/session.js";
import { request } from "./shared/api.js";
function l() {
  let e = (0, useCurrentUser)(),
    t = (0, hasPermission)(e, "catalog.manage"),
    [n, l] = (0, React.useState)([]),
    [r, d] = (0, React.useState)(""),
    [o, h] = (0, React.useState)(""),
    [u, m] = (0, React.useState)(""),
    [g, p] = (0, React.useState)(""),
    j = (0, React.useCallback)(
      () =>
        (0, request)("/offices")
          .then(l)
          .catch((e) => m(e.message)),
      [],
    );
  async function x(e) {
    (e.preventDefault(), m(""), p(""));
    try {
      (await (0, request)("/offices", {
        method: "POST",
        body: { code: r.trim(), name: o.trim() },
      }),
        d(""),
        h(""),
        p("Đã thêm Văn phòng"),
        j());
    } catch (e) {
      m(e.message);
    }
  }
  async function v(e) {
    (m(""), p(""));
    try {
      (await (0, request)("/offices/".concat(e.id), {
        method: "PATCH",
        body: { isActive: !e.isActive },
      }),
        j());
    } catch (e) {
      m(e.message);
    }
  }
  async function y(e) {
    let t = window.prompt("Tên Văn phòng", e.name);
    if (t && t.trim() !== e.name) {
      (m(""), p(""));
      try {
        (await (0, request)("/offices/".concat(e.id), {
          method: "PATCH",
          body: { name: t.trim() },
        }),
          j());
      } catch (e) {
        m(e.message);
      }
    }
  }
  return (
    (0, React.useEffect)(() => {
      j();
    }, [j]),
    (0, JSX.jsxs)(JSX.Fragment, {
      children: [
        (0, JSX.jsx)("div", {
          className: "page-head",
          children: (0, JSX.jsxs)("div", {
            children: [
              (0, JSX.jsx)("h1", { children: "Danh mục Văn phòng" }),
              (0, JSX.jsx)("p", {
                className: "sub",
                children: "Các Văn phòng Quản lý đường bộ trực thuộc Khu.",
              }),
            ],
          }),
        }),
        u &&
          (0, JSX.jsx)("div", {
            className: "alert error",
            role: "alert",
            children: u,
          }),
        g && (0, JSX.jsx)("div", { className: "alert success", children: g }),
        t &&
          (0, JSX.jsxs)("form", {
            className: "card",
            onSubmit: x,
            style: { marginBottom: "1rem" },
            children: [
              (0, JSX.jsx)("h2", { children: "Thêm Văn phòng" }),
              (0, JSX.jsxs)("div", {
                className: "grid2",
                children: [
                  (0, JSX.jsxs)("div", {
                    children: [
                      (0, JSX.jsx)("label", { htmlFor: "oc", children: "Mã" }),
                      (0, JSX.jsx)("input", {
                        id: "oc",
                        value: r,
                        onChange: (e) => d(e.target.value),
                        required: !0,
                      }),
                    ],
                  }),
                  (0, JSX.jsxs)("div", {
                    children: [
                      (0, JSX.jsx)("label", {
                        htmlFor: "on",
                        children: "Tên Văn phòng",
                      }),
                      (0, JSX.jsx)("input", {
                        id: "on",
                        value: o,
                        onChange: (e) => h(e.target.value),
                        required: !0,
                      }),
                    ],
                  }),
                ],
              }),
              (0, JSX.jsx)("div", {
                style: { marginTop: ".75rem" },
                children: (0, JSX.jsx)("button", {
                  className: "primary",
                  children: "Thêm Văn phòng",
                }),
              }),
            ],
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
                      (0, JSX.jsx)("th", { children: "Mã" }),
                      (0, JSX.jsx)("th", { children: "Tên Văn phòng" }),
                      (0, JSX.jsx)("th", { children: "Trạng thái" }),
                      t && (0, JSX.jsx)("th", { children: "Thao tác" }),
                    ],
                  }),
                }),
                (0, JSX.jsx)("tbody", {
                  children: n.map((e) =>
                    (0, JSX.jsxs)(
                      "tr",
                      {
                        children: [
                          (0, JSX.jsx)("td", { children: e.code }),
                          (0, JSX.jsx)("td", { children: e.name }),
                          (0, JSX.jsx)("td", {
                            children: (0, JSX.jsx)("span", {
                              className: "badge ".concat(
                                e.isActive ? "ok" : "bad",
                              ),
                              children: e.isActive ? "Đang dùng" : "Ngừng dùng",
                            }),
                          }),
                          t &&
                            (0, JSX.jsxs)("td", {
                              style: { whiteSpace: "nowrap" },
                              children: [
                                (0, JSX.jsx)("button", {
                                  onClick: () => y(e),
                                  children: "Đổi tên",
                                }),
                                " ",
                                (0, JSX.jsx)("button", {
                                  onClick: () => v(e),
                                  children: e.isActive
                                    ? "Ngừng dùng"
                                    : "Dùng lại",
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
            }),
            !n.length &&
              (0, JSX.jsxs)("div", {
                className: "empty",
                children: [
                  "Chưa có Văn phòng nào. ",
                  t
                    ? "Hãy thêm 04 Văn phòng của Khu để gán cho tài khoản."
                    : "",
                ],
              }),
          ],
        }),
      ],
    })
  );
}
export { l as default };
