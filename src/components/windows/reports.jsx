"use client";
// Phục dựng từ mô-đun 3751 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import { useCurrentUser } from "./shared/session.js";
import { useCatalogs, Message, Select } from "./shared/ui.js";
import { request } from "./shared/api.js";
import { permitStatus } from "./shared/labels.js";
let h = [
  ["summary", "Báo cáo tổng hợp (số liệu thống kê)"],
  ["permits", "Danh sách giấy phép"],
  ["expiring", "Giấy phép sắp hết hạn và đã hết hạn"],
  ["inspections", "Danh sách kiểm tra hiện trường"],
  ["findings", "Tồn tại cần theo dõi khắc phục"],
];
function d() {
  var e, n, t, d, o, u, p, m, x;
  let j = (0, useCurrentUser)(),
    g = (0, useCatalogs)(),
    [v, b] = (0, React.useState)({ type: "summary" }),
    [C, N] = (0, React.useState)(null),
    [f, H] = (0, React.useState)(""),
    y = (e, n) => b((t) => ({ ...t, [e]: n })),
    _ = (e) =>
      new URLSearchParams(
        Object.entries({ ...v, ...(e ? { format: e } : {}) }).filter((e) => {
          let [, n] = e;
          return n;
        }),
      ).toString();
  async function A() {
    H("");
    try {
      N(await (0, request)("/reports/dashboard?".concat(_())));
    } catch (e) {
      H(e.message);
    }
  }
  let k =
    "inspections" === v.type || "findings" === v.type
      ? "ngày kiểm tra"
      : "ngày cấp";
  return (0, JSX.jsxs)(JSX.Fragment, {
    children: [
      (0, JSX.jsx)("div", {
        className: "page-head",
        children: (0, JSX.jsxs)("div", {
          children: [
            (0, JSX.jsx)("h1", { children: "Báo cáo thống kê" }),
            (0, JSX.jsxs)("p", {
              className: "sub",
              children: [
                "Chọn loại báo cáo, khoảng thời gian và tiêu chí, rồi xuất Excel hoặc PDF.",
                j.isOfficeScoped &&
                  " Chỉ gồm dữ liệu của Văn phòng được phân công.",
              ],
            }),
          ],
        }),
      }),
      (0, JSX.jsx)(Message, { error: f }),
      (0, JSX.jsxs)("div", {
        className: "card",
        children: [
          (0, JSX.jsx)("label", { htmlFor: "rt", children: "Loại báo cáo" }),
          (0, JSX.jsx)("select", {
            id: "rt",
            value: v.type,
            onChange: (e) => y("type", e.target.value),
            children: h.map((e) => {
              let [n, t] = e;
              return (0, JSX.jsx)("option", { value: n, children: t }, n);
            }),
          }),
          (0, JSX.jsxs)("div", {
            className: "grid2",
            children: [
              (0, JSX.jsxs)("div", {
                children: [
                  (0, JSX.jsxs)("label", {
                    htmlFor: "rf",
                    children: ["Từ ", k],
                  }),
                  (0, JSX.jsx)("input", {
                    id: "rf",
                    type: "date",
                    value: null != (e = v.from) ? e : "",
                    onChange: (e) => y("from", e.target.value),
                  }),
                ],
              }),
              (0, JSX.jsxs)("div", {
                children: [
                  (0, JSX.jsxs)("label", {
                    htmlFor: "rto",
                    children: ["Đến ", k],
                  }),
                  (0, JSX.jsx)("input", {
                    id: "rto",
                    type: "date",
                    value: null != (n = v.to) ? n : "",
                    onChange: (e) => y("to", e.target.value),
                  }),
                ],
              }),
              !j.isOfficeScoped &&
                (0, JSX.jsxs)("div", {
                  children: [
                    (0, JSX.jsx)("label", {
                      htmlFor: "ro",
                      children: "Văn phòng",
                    }),
                    (0, JSX.jsx)(Select, {
                      id: "ro",
                      value: null != (t = v.officeId) ? t : "",
                      onChange: (e) => y("officeId", e),
                      items: g.offices,
                      placeholder: "Tất cả",
                    }),
                  ],
                }),
              (0, JSX.jsxs)("div", {
                children: [
                  (0, JSX.jsx)("label", {
                    htmlFor: "ri",
                    children: "Loại giấy phép",
                  }),
                  (0, JSX.jsxs)("select", {
                    id: "ri",
                    value: null != (d = v.issuerType) ? d : "",
                    onChange: (e) => y("issuerType", e.target.value),
                    children: [
                      (0, JSX.jsx)("option", { value: "", children: "Tất cả" }),
                      (0, JSX.jsx)("option", {
                        value: "KHU",
                        children: "Khu QLĐB III cấp",
                      }),
                      (0, JSX.jsx)("option", {
                        value: "KHAC",
                        children: "Cơ quan khác cấp",
                      }),
                    ],
                  }),
                ],
              }),
              (0, JSX.jsxs)("div", {
                children: [
                  (0, JSX.jsx)("label", {
                    htmlFor: "rs",
                    children: "Trạng thái giấy phép",
                  }),
                  (0, JSX.jsxs)("select", {
                    id: "rs",
                    value: null != (o = v.status) ? o : "",
                    onChange: (e) => y("status", e.target.value),
                    children: [
                      (0, JSX.jsx)("option", { value: "", children: "Tất cả" }),
                      Object.entries(permitStatus).map((e) => {
                        let [n, [t]] = e;
                        return (0, JSX.jsx)(
                          "option",
                          { value: n, children: t },
                          n,
                        );
                      }),
                    ],
                  }),
                ],
              }),
              (0, JSX.jsxs)("div", {
                children: [
                  (0, JSX.jsx)("label", {
                    htmlFor: "rr",
                    children: "Tuyến đường",
                  }),
                  (0, JSX.jsx)(Select, {
                    id: "rr",
                    value: null != (u = v.routeId) ? u : "",
                    onChange: (e) => y("routeId", e),
                    items: g.routes,
                    placeholder: "Tất cả",
                  }),
                ],
              }),
              (0, JSX.jsxs)("div", {
                children: [
                  (0, JSX.jsx)("label", {
                    htmlFor: "ra",
                    children: "Cơ quan cấp",
                  }),
                  (0, JSX.jsx)(Select, {
                    id: "ra",
                    value: null != (p = v.authorityId) ? p : "",
                    onChange: (e) => y("authorityId", e),
                    items: g.authorities,
                    placeholder: "Tất cả",
                  }),
                ],
              }),
              (0, JSX.jsxs)("div", {
                children: [
                  (0, JSX.jsx)("label", { htmlFor: "rj", children: "Địa bàn" }),
                  (0, JSX.jsx)(Select, {
                    id: "rj",
                    value: null != (m = v.jurisdictionId) ? m : "",
                    onChange: (e) => y("jurisdictionId", e),
                    items: g.jurisdictions,
                    placeholder: "Tất cả",
                  }),
                ],
              }),
              (0, JSX.jsxs)("div", {
                children: [
                  (0, JSX.jsx)("label", {
                    htmlFor: "rg",
                    children: "Đơn vị thi công",
                  }),
                  (0, JSX.jsx)(Select, {
                    id: "rg",
                    value: null != (x = v.organizationId) ? x : "",
                    onChange: (e) => y("organizationId", e),
                    items: g.organizations,
                    placeholder: "Tất cả",
                  }),
                ],
              }),
            ],
          }),
          (0, JSX.jsxs)("div", {
            style: {
              marginTop: "1rem",
              display: "flex",
              gap: ".5rem",
              flexWrap: "wrap",
            },
            children: [
              (0, JSX.jsx)("a", {
                className: "btn primary",
                href: "/api/reports/export?".concat(_("xlsx")),
                children: "Xuất Excel",
              }),
              (0, JSX.jsx)("a", {
                className: "btn primary",
                href: "/api/reports/export?".concat(_("pdf")),
                children: "Xuất PDF",
              }),
              (0, JSX.jsx)("button", {
                onClick: A,
                children: "Xem nhanh số liệu thống kê",
              }),
            ],
          }),
        ],
      }),
      C &&
        (0, JSX.jsxs)("div", {
          className: "card table-wrap",
          style: { marginTop: "1rem" },
          children: [
            (0, JSX.jsx)("h2", { children: "Thống kê theo Văn phòng" }),
            (0, JSX.jsxs)("table", {
              children: [
                (0, JSX.jsx)("thead", {
                  children: (0, JSX.jsxs)("tr", {
                    children: [
                      (0, JSX.jsx)("th", { children: "Văn phòng" }),
                      (0, JSX.jsx)("th", { children: "Tổng" }),
                      (0, JSX.jsx)("th", { children: "Đang thi công" }),
                      (0, JSX.jsx)("th", { children: "Sắp hết hạn" }),
                      (0, JSX.jsx)("th", { children: "Đã hết hạn" }),
                      (0, JSX.jsx)("th", { children: "Chưa kiểm tra" }),
                      (0, JSX.jsx)("th", {
                        children: "Tồn tại chưa khắc phục",
                      }),
                    ],
                  }),
                }),
                (0, JSX.jsx)("tbody", {
                  children: C.byOffice.map((e) =>
                    (0, JSX.jsxs)(
                      "tr",
                      {
                        children: [
                          (0, JSX.jsx)("td", { children: e.label }),
                          (0, JSX.jsx)("td", { children: e.tong }),
                          (0, JSX.jsx)("td", { children: e.dangThiCong }),
                          (0, JSX.jsx)("td", { children: e.sapHetHan }),
                          (0, JSX.jsx)("td", { children: e.daHetHan }),
                          (0, JSX.jsx)("td", { children: e.chuaKiemTra }),
                          (0, JSX.jsx)("td", { children: e.chuaKhacPhuc }),
                        ],
                      },
                      e.label,
                    ),
                  ),
                }),
              ],
            }),
            (0, JSX.jsxs)("p", {
              className: "sub",
              children: [
                "Tổng ",
                C.counts.total,
                " giấy phép (Khu cấp ",
                C.counts.khu,
                ", cơ quan khác cấp ",
                C.counts.khac,
                "); ",
                C.findings.chuaXong,
                "/",
                C.findings.tong,
                " tồn tại chưa hoàn thành xử lý.",
              ],
            }),
          ],
        }),
    ],
  });
}
export { d as default };
