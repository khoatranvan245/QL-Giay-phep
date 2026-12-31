"use client";
// Phục dựng từ mô-đun 756 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import Link from "next/link";
import { upload, uploadForReport, saveFile } from "./shared/api.js";
import { Message } from "./shared/ui.js";
function d() {
  let e = (0, React.useRef)(null),
    [n, t] = (0, React.useState)(null),
    [a, d] = (0, React.useState)(null),
    [h, o] = (0, React.useState)(""),
    [m, u] = (0, React.useState)(""),
    [p, x] = (0, React.useState)(!1);
  async function g() {
    if (n) {
      (x(!0), o(""), u(""), d(null));
      try {
        d(await (0, upload)("/permits/import/preview", n));
      } catch (e) {
        o(e.message);
      }
      x(!1);
    }
  }
  async function j() {
    if (n) {
      (x(!0), o(""));
      try {
        let e = await (0, uploadForReport)("/permits/import/report", n);
        (0, saveFile)(e.blob, e.name);
      } catch (e) {
        o(e.message);
      }
      x(!1);
    }
  }
  async function v() {
    if (n) {
      (x(!0), o(""));
      try {
        let s = await (0, upload)("/permits/import/commit", n);
        (u(
          "Đã nhập ".concat(
            s.imported,
            " giấy phép. Giấy phép do Văn phòng nhập sẽ chờ Phòng xác nhận.",
          ),
        ),
          d(null),
          t(null),
          e.current && (e.current.value = ""));
      } catch (e) {
        o(e.message);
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
              (0, JSX.jsx)("h1", { children: "Nhập giấy phép từ Excel" }),
              (0, JSX.jsx)("p", {
                className: "sub",
                children:
                  "Kiểm tra trước khi nhập: phát hiện thiếu thông tin, sai mã, trùng số giấy phép, nghi trùng. Có dòng lỗi thì không nhập dòng nào.",
              }),
            ],
          }),
          (0, JSX.jsx)("a", {
            className: "btn",
            href: "/api/permits/import/template",
            children: "Tải biểu mẫu Excel",
          }),
        ],
      }),
      (0, JSX.jsx)(Message, { error: h, ok: m }),
      (0, JSX.jsxs)("div", {
        className: "card",
        children: [
          (0, JSX.jsx)("label", {
            htmlFor: "xf",
            children: "Chọn tệp Excel (.xlsx) đã điền theo biểu mẫu",
          }),
          (0, JSX.jsx)("input", {
            id: "xf",
            ref: e,
            type: "file",
            accept:
              ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            onChange: (e) => {
              var n, s;
              (t(
                null != (s = null == (n = e.target.files) ? void 0 : n[0])
                  ? s
                  : null,
              ),
                d(null),
                u(""));
            },
          }),
          (0, JSX.jsxs)("div", {
            style: {
              marginTop: ".75rem",
              display: "flex",
              gap: ".5rem",
              flexWrap: "wrap",
            },
            children: [
              (0, JSX.jsx)("button", {
                onClick: g,
                disabled: !n || p,
                children: "1. Kiểm tra tệp",
              }),
              (0, JSX.jsx)("button", {
                onClick: j,
                disabled: !n || p,
                children: "Tải báo cáo kiểm tra (Excel)",
              }),
              (0, JSX.jsx)("button", {
                className: "primary",
                onClick: v,
                disabled: !n || p || !a || a.invalid > 0 || 0 === a.total,
                children: "2. Nhập vào hệ thống",
              }),
            ],
          }),
        ],
      }),
      a &&
        (0, JSX.jsxs)("div", {
          className: "card",
          style: { marginTop: "1rem" },
          children: [
            (0, JSX.jsx)("h2", { children: "Kết quả kiểm tra" }),
            (0, JSX.jsxs)("p", {
              children: [
                "Tổng ",
                (0, JSX.jsx)("strong", { children: a.total }),
                " dòng: ",
                (0, JSX.jsxs)("span", {
                  className: "badge ok",
                  children: [a.valid, " hợp lệ"],
                }),
                " ",
                (0, JSX.jsxs)("span", {
                  className: "badge ".concat(a.invalid ? "bad" : ""),
                  children: [a.invalid, " lỗi"],
                }),
                " ",
                (0, JSX.jsxs)("span", {
                  className: "badge ".concat(a.withWarnings ? "warn" : ""),
                  children: [a.withWarnings, " có cảnh báo"],
                }),
              ],
            }),
            a.invalid > 0 &&
              (0, JSX.jsx)("div", {
                className: "alert error",
                children:
                  "Cần sửa các dòng lỗi trong tệp rồi kiểm tra lại. Dùng “Tải báo cáo kiểm tra” để xem từng dòng được đánh dấu.",
              }),
            0 === a.invalid &&
              a.total > 0 &&
              (0, JSX.jsx)("div", {
                className: "alert success",
                children:
                  "Không có lỗi. Soát các cảnh báo (nếu có) rồi bấm “Nhập vào hệ thống”.",
              }),
            a.errors.length > 0 &&
              (0, JSX.jsxs)("div", {
                className: "table-wrap",
                children: [
                  (0, JSX.jsx)("h2", { children: "Lỗi (chặn nhập)" }),
                  (0, JSX.jsxs)("table", {
                    children: [
                      (0, JSX.jsx)("thead", {
                        children: (0, JSX.jsxs)("tr", {
                          children: [
                            (0, JSX.jsx)("th", { children: "Dòng" }),
                            (0, JSX.jsx)("th", { children: "Số GP" }),
                            (0, JSX.jsx)("th", { children: "Lỗi" }),
                          ],
                        }),
                      }),
                      (0, JSX.jsx)("tbody", {
                        children: a.errors.map((e) =>
                          (0, JSX.jsxs)(
                            "tr",
                            {
                              children: [
                                (0, JSX.jsx)("td", { children: e.row }),
                                (0, JSX.jsx)("td", { children: e.permitNo }),
                                (0, JSX.jsx)("td", {
                                  children: e.errors.join("; "),
                                }),
                              ],
                            },
                            e.row,
                          ),
                        ),
                      }),
                    ],
                  }),
                ],
              }),
            a.warnings.length > 0 &&
              (0, JSX.jsxs)("div", {
                className: "table-wrap",
                style: { marginTop: "1rem" },
                children: [
                  (0, JSX.jsx)("h2", {
                    children: "Cảnh báo (không chặn nhập)",
                  }),
                  (0, JSX.jsxs)("table", {
                    children: [
                      (0, JSX.jsx)("thead", {
                        children: (0, JSX.jsxs)("tr", {
                          children: [
                            (0, JSX.jsx)("th", { children: "Dòng" }),
                            (0, JSX.jsx)("th", { children: "Số GP" }),
                            (0, JSX.jsx)("th", { children: "Cảnh báo" }),
                          ],
                        }),
                      }),
                      (0, JSX.jsx)("tbody", {
                        children: a.warnings.map((e) =>
                          (0, JSX.jsxs)(
                            "tr",
                            {
                              children: [
                                (0, JSX.jsx)("td", { children: e.row }),
                                (0, JSX.jsx)("td", { children: e.permitNo }),
                                (0, JSX.jsx)("td", {
                                  children: e.warnings.join("; "),
                                }),
                              ],
                            },
                            e.row,
                          ),
                        ),
                      }),
                    ],
                  }),
                ],
              }),
            a.newOrganizations.length > 0 &&
              (0, JSX.jsxs)("div", {
                style: { marginTop: "1rem" },
                children: [
                  (0, JSX.jsxs)("h2", {
                    children: [
                      "Đơn vị thi công sẽ được tạo mới (",
                      a.newOrganizations.length,
                      ")",
                    ],
                  }),
                  (0, JSX.jsx)("p", {
                    className: "sub",
                    children:
                      "Soát chính tả: nếu tên khác với đơn vị đã có trong danh mục chỉ do viết sai, hãy sửa tệp để tránh tạo trùng.",
                  }),
                  (0, JSX.jsx)("ul", {
                    children: a.newOrganizations.map((e) =>
                      (0, JSX.jsx)("li", { children: e }, e),
                    ),
                  }),
                ],
              }),
          ],
        }),
      (0, JSX.jsx)("p", {
        style: { marginTop: "1rem" },
        children: (0, JSX.jsx)(Link, {
          href: "/permits",
          children: "← Về danh sách giấy phép",
        }),
      }),
    ],
  });
}
export { d as default };
