"use client";
// Phục dựng từ mô-đun 8064 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import Link from "next/link";
import { useCurrentUser, hasPermission } from "./shared/session.js";
import { useCatalogs, Select, Badge, Pager } from "./shared/ui.js";
import { request } from "./shared/api.js";
import {
  permitStatus,
  issuerType,
  formatKm,
  formatDate,
} from "./shared/labels.js";
function o() {
  var e, t, n, i, o, u, m, x, p, j, g, v;
  let N = (0, useCurrentUser)(),
    b = (0, useCatalogs)(),
    [C, f] = (0, React.useState)({}),
    [y, H] = (0, React.useState)(1),
    [k, _] = (0, React.useState)(!0),
    [T, A] = (0, React.useState)(!1);
  ((0, React.useEffect)(() => {
    let e = {};
    (new URLSearchParams(window.location.search).forEach((t, n) => {
      e[n] = t;
    }),
      Object.keys(e).length && f(e),
      A(!0));
  }, []),
    (0, React.useEffect)(() => {
      _(window.innerWidth > 860);
    }, []));
  let [w, U] = (0, React.useState)(null),
    [E, D] = (0, React.useState)(""),
    I = (e, t) => {
      (H(1), f((n) => ({ ...n, [e]: t })));
    },
    S = (0, React.useCallback)(() => {
      var e;
      let t = new URLSearchParams({ page: String(y) });
      for (let [n, l] of Object.entries(C))
        l &&
          t.set(
            n,
            "kmFrom" === n || "kmTo" === n
              ? String(
                  null !=
                    (e = (function (e) {
                      let t = /^(?:km)?\s*(\d+)\s*\+\s*(\d{1,3})$/i.exec(
                        e.trim(),
                      );
                      return t
                        ? 1e3 * Number(t[1]) + Number(t[2].padEnd(3, "0"))
                        : /^\d+$/.test(e.trim())
                          ? Number(e)
                          : null;
                    })(l))
                    ? e
                    : "",
                )
              : l,
          );
      (0, request)("/permits?".concat(t))
        .then(U)
        .catch((e) => D(e.message));
    }, [C, y]);
  return (
    (0, React.useEffect)(() => {
      if (!T) return;
      let e = setTimeout(S, 250);
      return () => clearTimeout(e);
    }, [S, T]),
    (0, JSX.jsxs)(JSX.Fragment, {
      children: [
        (0, JSX.jsxs)("div", {
          className: "page-head",
          children: [
            (0, JSX.jsxs)("div", {
              children: [
                (0, JSX.jsx)("h1", { children: "Giấy phép thi công" }),
                (0, JSX.jsx)("p", {
                  className: "sub",
                  children:
                    "Giấy phép do Khu cấp và do cơ quan khác cấp trong phạm vi quản lý.",
                }),
              ],
            }),
            (0, JSX.jsxs)("div", {
              style: { display: "flex", gap: ".5rem", flexWrap: "wrap" },
              children: [
                (0, hasPermission)(N, "permit.import") &&
                  (0, JSX.jsx)(Link, {
                    href: "/permits/import",
                    children: (0, JSX.jsx)("button", {
                      children: "Nhập từ Excel",
                    }),
                  }),
                (0, hasPermission)(N, "permit.write") &&
                  (0, JSX.jsx)(Link, {
                    href: "/permits/new",
                    children: (0, JSX.jsx)("button", {
                      className: "primary",
                      children: "Thêm giấy phép",
                    }),
                  }),
              ],
            }),
          ],
        }),
        E && (0, JSX.jsx)("div", { className: "alert error", children: E }),
        (0, JSX.jsxs)("details", {
          className: "card",
          style: { marginBottom: "1rem" },
          open: k,
          onToggle: (e) => _(e.target.open),
          children: [
            (0, JSX.jsx)("summary", {
              style: { cursor: "pointer", fontWeight: 600 },
              children: "Tìm kiếm và bộ lọc",
            }),
            (0, JSX.jsxs)("div", {
              className: "grid2",
              children: [
                (0, JSX.jsxs)("div", {
                  children: [
                    (0, JSX.jsx)("label", {
                      htmlFor: "q",
                      children: "Tìm theo số GP, mã, công trình, đơn vị",
                    }),
                    (0, JSX.jsx)("input", {
                      id: "q",
                      value: null != (e = C.q) ? e : "",
                      onChange: (e) => I("q", e.target.value),
                    }),
                  ],
                }),
                (0, JSX.jsxs)("div", {
                  children: [
                    (0, JSX.jsx)("label", {
                      htmlFor: "it",
                      children: "Loại giấy phép",
                    }),
                    (0, JSX.jsxs)("select", {
                      id: "it",
                      value: null != (t = C.issuerType) ? t : "",
                      onChange: (e) => I("issuerType", e.target.value),
                      children: [
                        (0, JSX.jsx)("option", {
                          value: "",
                          children: "Tất cả",
                        }),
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
                      htmlFor: "st",
                      children: "Trạng thái",
                    }),
                    (0, JSX.jsxs)("select", {
                      id: "st",
                      value: null != (n = C.status) ? n : "",
                      onChange: (e) => I("status", e.target.value),
                      children: [
                        (0, JSX.jsx)("option", {
                          value: "",
                          children: "Tất cả",
                        }),
                        Object.entries(permitStatus).map((e) => {
                          let [t, [n]] = e;
                          return (0, JSX.jsx)(
                            "option",
                            { value: t, children: n },
                            t,
                          );
                        }),
                      ],
                    }),
                  ],
                }),
                (0, JSX.jsxs)("div", {
                  children: [
                    (0, JSX.jsx)("label", {
                      htmlFor: "au",
                      children: "Cơ quan cấp",
                    }),
                    (0, JSX.jsx)(Select, {
                      id: "au",
                      value: null != (i = C.authorityId) ? i : "",
                      onChange: (e) => I("authorityId", e),
                      items: b.authorities,
                      placeholder: "Tất cả",
                    }),
                  ],
                }),
                (0, JSX.jsxs)("div", {
                  children: [
                    (0, JSX.jsx)("label", {
                      htmlFor: "rt",
                      children: "Tuyến đường",
                    }),
                    (0, JSX.jsx)(Select, {
                      id: "rt",
                      value: null != (o = C.routeId) ? o : "",
                      onChange: (e) => I("routeId", e),
                      items: b.routes,
                      placeholder: "Tất cả",
                    }),
                  ],
                }),
                (0, JSX.jsxs)("div", {
                  children: [
                    (0, JSX.jsx)("label", {
                      htmlFor: "of",
                      children: "Văn phòng phụ trách",
                    }),
                    (0, JSX.jsx)(Select, {
                      id: "of",
                      value: null != (u = C.officeId) ? u : "",
                      onChange: (e) => I("officeId", e),
                      items: b.offices,
                      placeholder: "Tất cả",
                    }),
                  ],
                }),
                (0, JSX.jsxs)("div", {
                  children: [
                    (0, JSX.jsx)("label", {
                      htmlFor: "jr",
                      children: "Địa bàn",
                    }),
                    (0, JSX.jsx)(Select, {
                      id: "jr",
                      value: null != (m = C.jurisdictionId) ? m : "",
                      onChange: (e) => I("jurisdictionId", e),
                      items: b.jurisdictions,
                      placeholder: "Tất cả",
                    }),
                  ],
                }),
                (0, JSX.jsxs)("div", {
                  children: [
                    (0, JSX.jsx)("label", {
                      htmlFor: "og",
                      children: "Đơn vị thi công",
                    }),
                    (0, JSX.jsx)(Select, {
                      id: "og",
                      value: null != (x = C.organizationId) ? x : "",
                      onChange: (e) => I("organizationId", e),
                      items: b.organizations,
                      placeholder: "Tất cả",
                    }),
                  ],
                }),
                (0, JSX.jsxs)("div", {
                  children: [
                    (0, JSX.jsx)("label", {
                      htmlFor: "k1",
                      children: "Lý trình từ (Km123+500)",
                    }),
                    (0, JSX.jsx)("input", {
                      id: "k1",
                      value: null != (p = C.kmFrom) ? p : "",
                      onChange: (e) => I("kmFrom", e.target.value),
                    }),
                  ],
                }),
                (0, JSX.jsxs)("div", {
                  children: [
                    (0, JSX.jsx)("label", {
                      htmlFor: "k2",
                      children: "Lý trình đến",
                    }),
                    (0, JSX.jsx)("input", {
                      id: "k2",
                      value: null != (j = C.kmTo) ? j : "",
                      onChange: (e) => I("kmTo", e.target.value),
                    }),
                  ],
                }),
                (0, JSX.jsxs)("div", {
                  children: [
                    (0, JSX.jsx)("label", {
                      htmlFor: "e1",
                      children: "Hết hạn từ ngày",
                    }),
                    (0, JSX.jsx)("input", {
                      id: "e1",
                      type: "date",
                      value: null != (g = C.endFrom) ? g : "",
                      onChange: (e) => I("endFrom", e.target.value),
                    }),
                  ],
                }),
                (0, JSX.jsxs)("div", {
                  children: [
                    (0, JSX.jsx)("label", {
                      htmlFor: "e2",
                      children: "Hết hạn đến ngày",
                    }),
                    (0, JSX.jsx)("input", {
                      id: "e2",
                      type: "date",
                      value: null != (v = C.endTo) ? v : "",
                      onChange: (e) => I("endTo", e.target.value),
                    }),
                  ],
                }),
              ],
            }),
            (0, JSX.jsx)("div", {
              className: "checks",
              style: { marginTop: ".5rem" },
              children: (0, JSX.jsxs)("label", {
                children: [
                  (0, JSX.jsx)("input", {
                    type: "checkbox",
                    checked: "true" === C.unconfirmed,
                    onChange: (e) =>
                      I("unconfirmed", e.target.checked ? "true" : ""),
                  }),
                  " Chỉ giấy phép chờ xác nhận",
                ],
              }),
            }),
            (0, JSX.jsx)("div", {
              style: { marginTop: ".5rem" },
              children: (0, JSX.jsx)("button", {
                onClick: () => {
                  (f({}), H(1));
                },
                children: "Xóa bộ lọc",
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
                      (0, JSX.jsx)("th", { children: "Mã / Số GP" }),
                      (0, JSX.jsx)("th", { children: "Loại" }),
                      (0, JSX.jsx)("th", { children: "Đơn vị thi công" }),
                      (0, JSX.jsx)("th", { children: "Công trình" }),
                      (0, JSX.jsx)("th", { children: "Tuyến, lý trình" }),
                      (0, JSX.jsx)("th", { children: "Hết hạn" }),
                      (0, JSX.jsx)("th", { children: "Trạng thái" }),
                      (0, JSX.jsx)("th", { children: "Văn phòng" }),
                    ],
                  }),
                }),
                (0, JSX.jsx)("tbody", {
                  children:
                    null == w
                      ? void 0
                      : w.items.map((e) =>
                          (0, JSX.jsxs)(
                            "tr",
                            {
                              children: [
                                (0, JSX.jsxs)("td", {
                                  children: [
                                    (0, JSX.jsx)(Link, {
                                      href: "/permits/".concat(e.id),
                                      children: e.permitNo,
                                    }),
                                    (0, JSX.jsxs)("div", {
                                      className: "sub",
                                      children: [
                                        e.code,
                                        !e.confirmedAt &&
                                          (0, JSX.jsxs)(JSX.Fragment, {
                                            children: [
                                              " · ",
                                              (0, JSX.jsx)("span", {
                                                className: "badge warn",
                                                children: "Chờ xác nhận",
                                              }),
                                            ],
                                          }),
                                        e.isSample &&
                                          (0, JSX.jsxs)(JSX.Fragment, {
                                            children: [
                                              " · ",
                                              (0, JSX.jsx)("span", {
                                                className: "badge",
                                                children: "MẪU",
                                              }),
                                            ],
                                          }),
                                      ],
                                    }),
                                  ],
                                }),
                                (0, JSX.jsxs)("td", {
                                  children: [
                                    issuerType[e.issuerType],
                                    (0, JSX.jsx)("div", {
                                      className: "sub",
                                      children: e.authorityName,
                                    }),
                                  ],
                                }),
                                (0, JSX.jsx)("td", {
                                  children: e.organizationName,
                                }),
                                (0, JSX.jsx)("td", { children: e.workName }),
                                (0, JSX.jsxs)("td", {
                                  children: [
                                    e.routeCode,
                                    (0, JSX.jsxs)("div", {
                                      className: "sub",
                                      children: [
                                        (0, formatKm)(e.kmStartM),
                                        " – ",
                                        (0, formatKm)(e.kmEndM),
                                      ],
                                    }),
                                  ],
                                }),
                                (0, JSX.jsxs)("td", {
                                  children: [
                                    (0, formatDate)(e.effectiveEndDate),
                                    e.isExtended &&
                                      (0, JSX.jsx)("div", {
                                        className: "sub",
                                        children: "đã gia hạn",
                                      }),
                                  ],
                                }),
                                (0, JSX.jsx)("td", {
                                  children: (0, JSX.jsx)(Badge, {
                                    map: permitStatus,
                                    k: e.status,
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
            w &&
              !w.items.length &&
              (0, JSX.jsx)("div", {
                className: "empty",
                children: "Không có giấy phép phù hợp.",
              }),
          ],
        }),
        w &&
          (0, JSX.jsx)(Pager, {
            page: y,
            total: w.total,
            pageSize: w.pageSize,
            onPage: H,
          }),
      ],
    })
  );
}
export { o as default };
