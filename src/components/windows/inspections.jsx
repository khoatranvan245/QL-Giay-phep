"use client";
// Phục dựng từ mô-đun 2863 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import Link from "next/link";
import { useCurrentUser, hasPermission } from "./shared/session.js";
import { useCatalogs, Select, Badge, Pager } from "./shared/ui.js";
import { request } from "./shared/api.js";
import { inspectionStatus, formatDate } from "./shared/labels.js";
function d() {
  var e, t, n, s, d;
  let u = (0, useCurrentUser)(),
    m = (0, useCatalogs)(),
    [p, x] = (0, React.useState)({}),
    [g, j] = (0, React.useState)(1),
    [v, N] = (0, React.useState)(null),
    [C, b] = (0, React.useState)(""),
    _ = (e, t) => {
      (j(1), x((n) => ({ ...n, [e]: t })));
    },
    H = (0, React.useCallback)(() => {
      let e = new URLSearchParams({ page: String(g) });
      for (let [t, n] of Object.entries(p)) n && e.set(t, n);
      (0, request)("/inspections?".concat(e))
        .then(N)
        .catch((e) => b(e.message));
    }, [p, g]);
  return (
    (0, React.useEffect)(() => {
      let e = setTimeout(H, 250);
      return () => clearTimeout(e);
    }, [H]),
    (0, JSX.jsxs)(JSX.Fragment, {
      children: [
        (0, JSX.jsxs)("div", {
          className: "page-head",
          children: [
            (0, JSX.jsxs)("div", {
              children: [
                (0, JSX.jsx)("h1", { children: "Kiểm tra hiện trường" }),
                (0, JSX.jsx)("p", {
                  className: "sub",
                  children:
                    "Các đợt kiểm tra việc thực hiện giấy phép của 04 Văn phòng.",
                }),
              ],
            }),
            (0, hasPermission)(u, "inspection.write") &&
              (0, JSX.jsx)(Link, {
                href: "/inspections/new",
                children: (0, JSX.jsx)("button", {
                  className: "primary",
                  children: "Lập đợt kiểm tra",
                }),
              }),
          ],
        }),
        C && (0, JSX.jsx)("div", { className: "alert error", children: C }),
        (0, JSX.jsxs)("div", {
          className: "toolbar",
          children: [
            (0, JSX.jsx)("input", {
              "aria-label": "Tìm kiếm",
              placeholder: "Tìm theo mã, số GP, công trình, đơn vị",
              value: null != (e = p.q) ? e : "",
              onChange: (e) => _("q", e.target.value),
            }),
            (0, JSX.jsx)(Select, {
              value: null != (t = p.officeId) ? t : "",
              onChange: (e) => _("officeId", e),
              items: m.offices,
              placeholder: "Tất cả Văn phòng",
            }),
            (0, JSX.jsxs)("select", {
              "aria-label": "Trạng thái",
              value: null != (n = p.status) ? n : "",
              onChange: (e) => _("status", e.target.value),
              children: [
                (0, JSX.jsx)("option", {
                  value: "",
                  children: "Mọi trạng thái",
                }),
                Object.entries(inspectionStatus).map((e) => {
                  let [t, [n]] = e;
                  return (0, JSX.jsx)("option", { value: t, children: n }, t);
                }),
              ],
            }),
            (0, JSX.jsx)("input", {
              "aria-label": "Từ ngày",
              type: "date",
              value: null != (s = p.from) ? s : "",
              onChange: (e) => _("from", e.target.value),
            }),
            (0, JSX.jsx)("input", {
              "aria-label": "Đến ngày",
              type: "date",
              value: null != (d = p.to) ? d : "",
              onChange: (e) => _("to", e.target.value),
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
                      (0, JSX.jsx)("th", { children: "Mã đợt" }),
                      (0, JSX.jsx)("th", { children: "Ngày" }),
                      (0, JSX.jsx)("th", { children: "Giấy phép" }),
                      (0, JSX.jsx)("th", { children: "Văn phòng" }),
                      (0, JSX.jsx)("th", { children: "Người kiểm tra" }),
                      (0, JSX.jsx)("th", { children: "Tồn tại" }),
                      (0, JSX.jsx)("th", { children: "Trạng thái" }),
                    ],
                  }),
                }),
                (0, JSX.jsx)("tbody", {
                  children:
                    null == v
                      ? void 0
                      : v.items.map((e) =>
                          (0, JSX.jsxs)(
                            "tr",
                            {
                              children: [
                                (0, JSX.jsx)("td", {
                                  children: (0, JSX.jsx)(Link, {
                                    href: "/inspections/".concat(e.id),
                                    children: e.code,
                                  }),
                                }),
                                (0, JSX.jsx)("td", {
                                  children: (0, formatDate)(e.inspectDate),
                                }),
                                (0, JSX.jsxs)("td", {
                                  children: [
                                    (0, JSX.jsx)(Link, {
                                      href: "/permits/".concat(e.permitId),
                                      children: e.permitNo,
                                    }),
                                    (0, JSX.jsx)("div", {
                                      className: "sub",
                                      children: e.organizationName,
                                    }),
                                  ],
                                }),
                                (0, JSX.jsx)("td", { children: e.officeName }),
                                (0, JSX.jsx)("td", { children: e.inspectors }),
                                (0, JSX.jsxs)("td", {
                                  children: [
                                    e.openFindings,
                                    "/",
                                    e.findingsCount,
                                    " chưa xong",
                                  ],
                                }),
                                (0, JSX.jsx)("td", {
                                  children: (0, JSX.jsx)(Badge, {
                                    map: inspectionStatus,
                                    k: e.status,
                                  }),
                                }),
                              ],
                            },
                            e.id,
                          ),
                        ),
                }),
              ],
            }),
            v &&
              !v.items.length &&
              (0, JSX.jsx)("div", {
                className: "empty",
                children: "Chưa có đợt kiểm tra nào.",
              }),
          ],
        }),
        v &&
          (0, JSX.jsx)(Pager, {
            page: g,
            total: v.total,
            pageSize: v.pageSize,
            onPage: j,
          }),
      ],
    })
  );
}
export { d as default };
