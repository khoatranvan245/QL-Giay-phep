"use client";
// Phục dựng từ mô-đun 5229 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import { request } from "./shared/api.js";
function l() {
  let [e, t] = (0, React.useState)(null),
    [n, l] = (0, React.useState)("");
  return ((0, React.useEffect)(() => {
    (0, request)("/roles/matrix")
      .then(t)
      .catch((e) => l(e.message));
  }, []),
  n)
    ? (0, JSX.jsx)("div", { className: "alert error", children: n })
    : e
      ? (0, JSX.jsxs)(JSX.Fragment, {
          children: [
            (0, JSX.jsx)("div", {
              className: "page-head",
              children: (0, JSX.jsxs)("div", {
                children: [
                  (0, JSX.jsx)("h1", { children: "Ma trận phân quyền" }),
                  (0, JSX.jsx)("p", {
                    className: "sub",
                    children:
                      "Quyền được kiểm soát ở máy chủ. Vai trò Văn phòng chỉ thao tác trên dữ liệu thuộc Văn phòng được phân công.",
                  }),
                ],
              }),
            }),
            (0, JSX.jsx)("div", {
              className: "table-wrap card",
              style: { padding: 0 },
              children: (0, JSX.jsxs)("table", {
                children: [
                  (0, JSX.jsx)("thead", {
                    children: (0, JSX.jsxs)("tr", {
                      children: [
                        (0, JSX.jsx)("th", { children: "Chức năng" }),
                        e.roles.map((e) =>
                          (0, JSX.jsxs)(
                            "th",
                            {
                              className: "center",
                              children: [
                                e.name,
                                e.isOfficeScoped ? " (theo địa bàn)" : "",
                              ],
                            },
                            e.code,
                          ),
                        ),
                      ],
                    }),
                  }),
                  (0, JSX.jsx)("tbody", {
                    children: e.permissions.map((t) =>
                      (0, JSX.jsxs)(
                        "tr",
                        {
                          children: [
                            (0, JSX.jsx)("td", { children: t.description }),
                            e.roles.map((n) => {
                              let a, i;
                              return (0, JSX.jsx)(
                                "td",
                                {
                                  className: "center",
                                  children: ((a = n.code),
                                  (i = t.code),
                                  e.grants.some(
                                    (e) =>
                                      e.roleCode === a &&
                                      e.permissionCode === i,
                                  ))
                                    ? "✔"
                                    : "–",
                                },
                                n.code,
                              );
                            }),
                          ],
                        },
                        t.code,
                      ),
                    ),
                  }),
                ],
              }),
            }),
          ],
        })
      : (0, JSX.jsx)("p", { className: "sub", children: "Đang tải…" });
}
export { l as default };
