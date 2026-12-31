"use client";
// Phục dựng từ mô-đun 9533 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import * as Navigation from "next/navigation";
import { useCurrentUser, hasPermission } from "./shared/session.js";
import { request } from "./shared/api.js";
import { Message, Select } from "./shared/ui.js";
let o = {
    routes: {
      title: "Tuyến đường",
      fields: [
        { k: "code", l: "Mã tuyến", req: !0 },
        { k: "name", l: "Tên tuyến", req: !0 },
      ],
      hasClass: !0,
    },
    authorities: {
      title: "Cơ quan cấp phép",
      fields: [
        { k: "code", l: "Mã", req: !0 },
        { k: "name", l: "Tên cơ quan", req: !0 },
      ],
    },
    organizations: {
      title: "Đơn vị thi công",
      fields: [
        { k: "name", l: "Tên đơn vị", req: !0 },
        { k: "taxCode", l: "Mã số thuế" },
        { k: "address", l: "Địa chỉ" },
      ],
      codeless: !0,
    },
    jurisdictions: {
      title: "Địa bàn hành chính",
      fields: [
        { k: "code", l: "Mã", req: !0 },
        { k: "name", l: "Tên địa bàn", req: !0 },
      ],
      hasOffice: !0,
    },
  },
  d = { QL: "Quốc lộ", CAO_TOC: "Cao tốc", KHAC: "Khác" };
function h() {
  var e, a;
  let t = (0, useCurrentUser)(),
    { type: h } = (0, Navigation.useParams)(),
    u = o[h],
    [m, x] = (0, React.useState)([]),
    [j, g] = (0, React.useState)([]),
    [f, v] = (0, React.useState)(""),
    [p, b] = (0, React.useState)({}),
    [y, C] = (0, React.useState)(null),
    [N, k] = (0, React.useState)(""),
    [w, T] = (0, React.useState)(""),
    S =
      (0, hasPermission)(t, "catalog.manage") ||
      ("organizations" === h && (0, hasPermission)(t, "permit.write")),
    L = (0, hasPermission)(t, "catalog.manage"),
    q = (0, React.useCallback)(() => {
      (0, request)(
        "/catalogs/"
          .concat(h, "?all=true")
          .concat(f ? "&q=".concat(encodeURIComponent(f)) : ""),
      )
        .then(x)
        .catch((e) => k(e.message));
    }, [h, f]);
  if (
    ((0, React.useEffect)(() => {
      if (u) {
        let e = setTimeout(q, 250);
        return () => clearTimeout(e);
      }
    }, [q, u]),
    (0, React.useEffect)(() => {
      (0, request)("/offices")
        .then(g)
        .catch(() => {});
    }, []),
    (0, React.useEffect)(() => {
      (b((null == u ? void 0 : u.hasClass) ? { roadClass: "QL" } : {}),
        C(null));
    }, [h, u]),
    !u)
  )
    return (0, JSX.jsx)("div", {
      className: "alert error",
      children: "Danh mục không tồn tại",
    });
  async function P(e) {
    (e.preventDefault(), k(""), T(""));
    try {
      (y
        ? await (0, request)("/catalogs/".concat(h, "/").concat(y), {
            method: "PATCH",
            body: p,
          })
        : await (0, request)("/catalogs/".concat(h), {
            method: "POST",
            body: p,
          }),
        T(y ? "Đã cập nhật" : "Đã thêm"),
        b(u.hasClass ? { roadClass: "QL" } : {}),
        C(null),
        q());
    } catch (e) {
      k(e.message);
    }
  }
  async function E(e) {
    k("");
    try {
      (await (0, request)("/catalogs/".concat(h, "/").concat(e.id), {
        method: "PATCH",
        body: { isActive: !e.isActive },
      }),
        q());
    } catch (e) {
      k(e.message);
    }
  }
  return (0, JSX.jsxs)(JSX.Fragment, {
    children: [
      (0, JSX.jsx)("div", {
        className: "page-head",
        children: (0, JSX.jsx)("div", {
          children: (0, JSX.jsx)("h1", { children: u.title }),
        }),
      }),
      (0, JSX.jsx)(Message, { error: N, ok: w }),
      S &&
        (0, JSX.jsxs)("form", {
          className: "card",
          onSubmit: P,
          style: { marginBottom: "1rem" },
          children: [
            (0, JSX.jsxs)("h2", {
              children: [y ? "Sửa" : "Thêm", " ", u.title.toLowerCase()],
            }),
            (0, JSX.jsxs)("div", {
              className: "grid2",
              children: [
                u.fields.map((e) => {
                  var a;
                  return (0, JSX.jsxs)(
                    "div",
                    {
                      children: [
                        (0, JSX.jsx)("label", {
                          htmlFor: "c-".concat(e.k),
                          children: e.l,
                        }),
                        (0, JSX.jsx)("input", {
                          id: "c-".concat(e.k),
                          value: null != (a = p[e.k]) ? a : "",
                          required: e.req,
                          onChange: (a) => b({ ...p, [e.k]: a.target.value }),
                        }),
                      ],
                    },
                    e.k,
                  );
                }),
                u.hasClass &&
                  (0, JSX.jsxs)("div", {
                    children: [
                      (0, JSX.jsx)("label", {
                        htmlFor: "c-class",
                        children: "Loại đường",
                      }),
                      (0, JSX.jsx)("select", {
                        id: "c-class",
                        value: null != (e = p.roadClass) ? e : "QL",
                        onChange: (e) => b({ ...p, roadClass: e.target.value }),
                        children: Object.entries(d).map((e) => {
                          let [a, t] = e;
                          return (0, JSX.jsx)(
                            "option",
                            { value: a, children: t },
                            a,
                          );
                        }),
                      }),
                    ],
                  }),
                u.hasOffice &&
                  (0, JSX.jsxs)("div", {
                    children: [
                      (0, JSX.jsx)("label", {
                        htmlFor: "c-off",
                        children: "Văn phòng phụ trách",
                      }),
                      (0, JSX.jsx)(Select, {
                        id: "c-off",
                        value: null != (a = p.officeId) ? a : "",
                        onChange: (e) => b({ ...p, officeId: e || null }),
                        items: j,
                        placeholder: "(chưa gán)",
                      }),
                    ],
                  }),
              ],
            }),
            (0, JSX.jsxs)("div", {
              style: { marginTop: ".75rem", display: "flex", gap: ".5rem" },
              children: [
                (0, JSX.jsx)("button", {
                  className: "primary",
                  children: y ? "Lưu" : "Thêm",
                }),
                y &&
                  (0, JSX.jsx)("button", {
                    type: "button",
                    onClick: () => {
                      (C(null), b(u.hasClass ? { roadClass: "QL" } : {}));
                    },
                    children: "Hủy sửa",
                  }),
              ],
            }),
          ],
        }),
      (0, JSX.jsx)("div", {
        className: "toolbar",
        children: (0, JSX.jsx)("input", {
          "aria-label": "Tìm theo tên",
          placeholder: "Tìm theo tên",
          value: f,
          onChange: (e) => v(e.target.value),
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
                    !u.codeless && (0, JSX.jsx)("th", { children: "Mã" }),
                    (0, JSX.jsx)("th", { children: "Tên" }),
                    u.hasClass && (0, JSX.jsx)("th", { children: "Loại" }),
                    u.hasOffice &&
                      (0, JSX.jsx)("th", { children: "Văn phòng" }),
                    "organizations" === h &&
                      (0, JSX.jsx)("th", { children: "Mã số thuế" }),
                    (0, JSX.jsx)("th", { children: "Trạng thái" }),
                    L && (0, JSX.jsx)("th", { children: "Thao tác" }),
                  ],
                }),
              }),
              (0, JSX.jsx)("tbody", {
                children: m.map((e) => {
                  var a, t, n;
                  return (0, JSX.jsxs)(
                    "tr",
                    {
                      children: [
                        !u.codeless && (0, JSX.jsx)("td", { children: e.code }),
                        (0, JSX.jsx)("td", { children: e.name }),
                        u.hasClass &&
                          (0, JSX.jsx)("td", { children: d[e.roadClass] }),
                        u.hasOffice &&
                          (0, JSX.jsx)("td", {
                            children:
                              ((a = e.officeId),
                              null !=
                              (n =
                                null == (t = j.find((e) => e.id === a))
                                  ? void 0
                                  : t.name)
                                ? n
                                : ""),
                          }),
                        "organizations" === h &&
                          (0, JSX.jsx)("td", { children: e.taxCode }),
                        (0, JSX.jsx)("td", {
                          children: (0, JSX.jsx)("span", {
                            className: "badge ".concat(
                              e.isActive ? "ok" : "bad",
                            ),
                            children: e.isActive ? "Đang dùng" : "Ngừng dùng",
                          }),
                        }),
                        L &&
                          (0, JSX.jsxs)("td", {
                            style: { whiteSpace: "nowrap" },
                            children: [
                              (0, JSX.jsx)("button", {
                                onClick: () => {
                                  (C(e.id),
                                    b({
                                      code: e.code,
                                      name: e.name,
                                      roadClass: e.roadClass,
                                      taxCode: e.taxCode,
                                      address: e.address,
                                      officeId: e.officeId,
                                    }),
                                    window.scrollTo(0, 0));
                                },
                                children: "Sửa",
                              }),
                              " ",
                              (0, JSX.jsx)("button", {
                                onClick: () => E(e),
                                children: e.isActive
                                  ? "Ngừng dùng"
                                  : "Dùng lại",
                              }),
                            ],
                          }),
                      ],
                    },
                    e.id,
                  );
                }),
              }),
            ],
          }),
          !m.length &&
            (0, JSX.jsx)("div", {
              className: "empty",
              children: "Chưa có dữ liệu.",
            }),
        ],
      }),
    ],
  });
}
export { h as default };
