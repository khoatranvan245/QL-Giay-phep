"use client";
// Phục dựng từ mô-đun 9838 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import Link from "next/link";
import { useCurrentUser } from "./shared/session.js";
import { useCatalogs, Select, Badge, Pager } from "./shared/ui.js";
import { request, formatTime } from "./shared/api.js";
import { requestStatus, events, formatDate } from "./shared/labels.js";
function o() {
  let e = (0, useCurrentUser)(),
    t = (0, useCatalogs)(),
    [n, i] = (0, React.useState)("CHO_XU_LY"),
    [o, u] = (0, React.useState)(""),
    [m, p] = (0, React.useState)(1),
    [x, g] = (0, React.useState)(null),
    [j, N] = (0, React.useState)(""),
    v = (0, React.useCallback)(() => {
      let e = new URLSearchParams({
        status: n,
        page: String(m),
        ...(o ? { officeId: o } : {}),
      });
      (0, request)("/permits/requests/list?".concat(e))
        .then(g)
        .catch((e) => N(e.message));
    }, [n, o, m]);
  return (
    (0, React.useEffect)(() => {
      v();
    }, [v]),
    (0, JSX.jsxs)(JSX.Fragment, {
      children: [
        (0, JSX.jsx)("div", {
          className: "page-head",
          children: (0, JSX.jsxs)("div", {
            children: [
              (0, JSX.jsx)("h1", { children: "Đề xuất của Văn phòng" }),
              (0, JSX.jsxs)("p", {
                className: "sub",
                children: [
                  "Văn phòng đề xuất gia hạn, điều chỉnh, tạm dừng, thu hồi…; Phòng QL,TCGT xét duyệt trong trang chi tiết giấy phép (nút Duyệt / Từ chối).",
                  e.isOfficeScoped && " Chỉ hiện đề xuất của Văn phòng bạn.",
                ],
              }),
            ],
          }),
        }),
        j && (0, JSX.jsx)("div", { className: "alert error", children: j }),
        (0, JSX.jsxs)("div", {
          className: "toolbar",
          children: [
            (0, JSX.jsx)("select", {
              "aria-label": "Tình trạng",
              value: n,
              onChange: (e) => {
                (i(e.target.value), p(1));
              },
              children: Object.entries(requestStatus).map((e) => {
                let [t, [n]] = e;
                return (0, JSX.jsx)("option", { value: t, children: n }, t);
              }),
            }),
            !e.isOfficeScoped &&
              (0, JSX.jsx)(Select, {
                value: o,
                onChange: (e) => {
                  (u(e), p(1));
                },
                items: t.offices,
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
                      (0, JSX.jsx)("th", { children: "Ngày gửi" }),
                      (0, JSX.jsx)("th", { children: "Giấy phép" }),
                      (0, JSX.jsx)("th", { children: "Văn phòng" }),
                      (0, JSX.jsx)("th", { children: "Đề xuất" }),
                      (0, JSX.jsx)("th", { children: "Lý do" }),
                      (0, JSX.jsx)("th", { children: "Tình trạng" }),
                    ],
                  }),
                }),
                (0, JSX.jsx)("tbody", {
                  children:
                    null == x
                      ? void 0
                      : x.items.map((e) =>
                          (0, JSX.jsxs)(
                            "tr",
                            {
                              children: [
                                (0, JSX.jsxs)("td", {
                                  children: [
                                    (0, formatTime)(e.createdAt),
                                    (0, JSX.jsx)("div", {
                                      className: "sub",
                                      children: e.createdByName,
                                    }),
                                  ],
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
                                (0, JSX.jsxs)("td", {
                                  children: [
                                    events[e.requestType],
                                    e.newEndDate &&
                                      (0, JSX.jsxs)("div", {
                                        className: "sub",
                                        children: [
                                          "đến ",
                                          (0, formatDate)(e.newEndDate),
                                        ],
                                      }),
                                  ],
                                }),
                                (0, JSX.jsx)("td", { children: e.note }),
                                (0, JSX.jsxs)("td", {
                                  children: [
                                    (0, JSX.jsx)(Badge, {
                                      map: requestStatus,
                                      k: e.status,
                                    }),
                                    e.response &&
                                      (0, JSX.jsx)("div", {
                                        className: "sub",
                                        children: e.response,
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
            x &&
              !x.items.length &&
              (0, JSX.jsx)("div", {
                className: "empty",
                children: "Không có đề xuất.",
              }),
          ],
        }),
        x &&
          (0, JSX.jsx)(Pager, {
            page: m,
            total: x.total,
            pageSize: x.pageSize,
            onPage: p,
          }),
      ],
    })
  );
}
export { o as default };
