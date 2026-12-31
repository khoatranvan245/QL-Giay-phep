"use client";
// Phục dựng từ mô-đun 9370 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import Link from "next/link";
import { useCatalogs, Select, Badge, Pager } from "./shared/ui.js";
import { request } from "./shared/api.js";
import { formatDate, findingStatus } from "./shared/labels.js";
function d() {
  let e = (0, useCatalogs)(),
    [t, n] = (0, React.useState)(""),
    [i, d] = (0, React.useState)("open"),
    [o, u] = (0, React.useState)(1),
    [m, p] = (0, React.useState)(null),
    [x, j] = (0, React.useState)("");
  (0, React.useEffect)(() => {
    let e = new URLSearchParams(window.location.search).get("mode");
    ("overdue" === e || "all" === e) && d(e);
  }, []);
  let g = (0, React.useCallback)(() => {
    let e = new URLSearchParams({
      page: String(o),
      ...(t ? { officeId: t } : {}),
      ...("overdue" === i
        ? { overdue: "true" }
        : "all" === i
          ? { scope: "all" }
          : {}),
    });
    (0, request)("/findings?".concat(e))
      .then(p)
      .catch((e) => j(e.message));
  }, [t, i, o]);
  return (
    (0, React.useEffect)(() => {
      g();
    }, [g]),
    (0, JSX.jsxs)(JSX.Fragment, {
      children: [
        (0, JSX.jsx)("div", {
          className: "page-head",
          children: (0, JSX.jsxs)("div", {
            children: [
              (0, JSX.jsx)("h1", { children: "Tồn tại và khắc phục" }),
              (0, JSX.jsx)("p", {
                className: "sub",
                children:
                  "Theo dõi từng tồn tại, vi phạm đến khi được khắc phục và Phòng xác nhận.",
              }),
            ],
          }),
        }),
        x && (0, JSX.jsx)("div", { className: "alert error", children: x }),
        (0, JSX.jsxs)("div", {
          className: "toolbar",
          children: [
            (0, JSX.jsxs)("select", {
              "aria-label": "Phạm vi",
              value: i,
              onChange: (e) => {
                (d(e.target.value), u(1));
              },
              children: [
                (0, JSX.jsx)("option", {
                  value: "open",
                  children: "Chưa hoàn thành xử lý",
                }),
                (0, JSX.jsx)("option", {
                  value: "overdue",
                  children: "Quá hạn khắc phục",
                }),
                (0, JSX.jsx)("option", { value: "all", children: "Tất cả" }),
              ],
            }),
            (0, JSX.jsx)(Select, {
              value: t,
              onChange: (e) => {
                (n(e), u(1));
              },
              items: e.offices,
              placeholder: "Tất cả Văn phòng",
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
                      (0, JSX.jsx)("th", { children: "Tồn tại" }),
                      (0, JSX.jsx)("th", { children: "Yêu cầu khắc phục" }),
                      (0, JSX.jsx)("th", { children: "Thời hạn" }),
                      (0, JSX.jsx)("th", { children: "Trạng thái" }),
                      (0, JSX.jsx)("th", { children: "Giấy phép" }),
                      (0, JSX.jsx)("th", { children: "Đợt kiểm tra" }),
                      (0, JSX.jsx)("th", { children: "Văn phòng" }),
                    ],
                  }),
                }),
                (0, JSX.jsx)("tbody", {
                  children:
                    null == m
                      ? void 0
                      : m.items.map((e) =>
                          (0, JSX.jsxs)(
                            "tr",
                            {
                              children: [
                                (0, JSX.jsx)("td", { children: e.description }),
                                (0, JSX.jsx)("td", { children: e.requirement }),
                                (0, JSX.jsxs)("td", {
                                  children: [
                                    (0, formatDate)(e.dueDate),
                                    e.overdue &&
                                      (0, JSX.jsx)("div", {
                                        children: (0, JSX.jsx)("span", {
                                          className: "badge bad",
                                          children: "Quá hạn",
                                        }),
                                      }),
                                  ],
                                }),
                                (0, JSX.jsx)("td", {
                                  children: (0, JSX.jsx)(Badge, {
                                    map: findingStatus,
                                    k: e.status,
                                  }),
                                }),
                                (0, JSX.jsxs)("td", {
                                  children: [
                                    (0, JSX.jsx)(Link, {
                                      href: "/permits/".concat(e.permitId),
                                      children: e.permitNo,
                                    }),
                                    (0, JSX.jsx)("div", {
                                      className: "sub",
                                      children: e.workName,
                                    }),
                                  ],
                                }),
                                (0, JSX.jsx)("td", {
                                  children: (0, JSX.jsx)(Link, {
                                    href: "/inspections/".concat(
                                      e.inspectionId,
                                    ),
                                    children: e.inspectionCode,
                                  }),
                                }),
                                (0, JSX.jsx)("td", { children: e.officeName }),
                              ],
                            },
                            e.id,
                          ),
                        ),
                }),
              ],
            }),
            m &&
              !m.items.length &&
              (0, JSX.jsx)("div", {
                className: "empty",
                children: "Không có tồn tại thuộc diện này.",
              }),
          ],
        }),
        m &&
          (0, JSX.jsx)(Pager, {
            page: o,
            total: m.total,
            pageSize: m.pageSize,
            onPage: u,
          }),
      ],
    })
  );
}
export { d as default };
