"use client";
// Phục dựng từ mô-đun 9648 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import { request, formatTime } from "./shared/api.js";
import { useCurrentUser } from "./shared/session.js";
let r = [
  { code: "QUAN_TRI", name: "Quản trị hệ thống" },
  { code: "PHONG_QL_TCGT", name: "Phòng QL,TCGT" },
  { code: "PHONG_QLBT", name: "Phòng QLBT" },
  { code: "VAN_PHONG", name: "Văn phòng QLĐB III" },
];
function o(e) {
  var t, n, i, o, d, c;
  let { user: h, offices: u, onClose: m, onSaved: p } = e,
    [g, x] = (0, React.useState)({
      username: null != (t = null == h ? void 0 : h.username) ? t : "",
      fullName: null != (n = null == h ? void 0 : h.fullName) ? n : "",
      email: null != (i = null == h ? void 0 : h.email) ? i : "",
      phone: null != (o = null == h ? void 0 : h.phone) ? o : "",
      roleCode: null != (d = null == h ? void 0 : h.roleCode) ? d : "VAN_PHONG",
      password: "",
      officeIds:
        null != (c = null == h ? void 0 : h.offices.map((e) => e.id)) ? c : [],
    }),
    [j, v] = (0, React.useState)(""),
    [f, b] = (0, React.useState)(!1),
    k = "VAN_PHONG" === g.roleCode,
    N = (e, t) => x((n) => ({ ...n, [e]: t }));
  async function y(e) {
    (e.preventDefault(), b(!0), v(""));
    let t = {
      fullName: g.fullName.trim(),
      email: g.email.trim() || null,
      phone: g.phone.trim() || null,
      roleCode: g.roleCode,
      officeIds: k ? g.officeIds : [],
    };
    try {
      (h
        ? await (0, request)("/users/".concat(h.id), {
            method: "PATCH",
            body: t,
          })
        : await (0, request)("/users", {
            method: "POST",
            body: { ...t, username: g.username.trim(), password: g.password },
          }),
        p(
          h
            ? "Đã cập nhật tài khoản"
            : "Đã tạo tài khoản. Người dùng phải đổi mật khẩu khi đăng nhập lần đầu.",
        ));
    } catch (e) {
      (v(e.message), b(!1));
    }
  }
  return (0, JSX.jsx)("div", {
    className: "modal-bg",
    role: "dialog",
    "aria-modal": "true",
    "aria-label": h ? "Sửa tài khoản" : "Thêm tài khoản",
    children: (0, JSX.jsxs)("form", {
      className: "modal",
      onSubmit: y,
      children: [
        (0, JSX.jsx)("h2", {
          children: h ? "Sửa tài khoản" : "Thêm tài khoản",
        }),
        j &&
          (0, JSX.jsx)("div", {
            className: "alert error",
            role: "alert",
            children: j,
          }),
        (0, JSX.jsxs)("div", {
          className: "grid2",
          children: [
            (0, JSX.jsxs)("div", {
              children: [
                (0, JSX.jsx)("label", {
                  htmlFor: "fu",
                  children: "Tên đăng nhập",
                }),
                (0, JSX.jsx)("input", {
                  id: "fu",
                  value: g.username,
                  onChange: (e) => N("username", e.target.value),
                  disabled: !!h,
                  required: !0,
                }),
              ],
            }),
            (0, JSX.jsxs)("div", {
              children: [
                (0, JSX.jsx)("label", { htmlFor: "ff", children: "Họ và tên" }),
                (0, JSX.jsx)("input", {
                  id: "ff",
                  value: g.fullName,
                  onChange: (e) => N("fullName", e.target.value),
                  required: !0,
                }),
              ],
            }),
            (0, JSX.jsxs)("div", {
              children: [
                (0, JSX.jsx)("label", { htmlFor: "fe", children: "Email" }),
                (0, JSX.jsx)("input", {
                  id: "fe",
                  type: "email",
                  value: g.email,
                  onChange: (e) => N("email", e.target.value),
                }),
              ],
            }),
            (0, JSX.jsxs)("div", {
              children: [
                (0, JSX.jsx)("label", {
                  htmlFor: "fp",
                  children: "Điện thoại",
                }),
                (0, JSX.jsx)("input", {
                  id: "fp",
                  value: g.phone,
                  onChange: (e) => N("phone", e.target.value),
                }),
              ],
            }),
          ],
        }),
        (0, JSX.jsx)("label", { htmlFor: "fr", children: "Vai trò" }),
        (0, JSX.jsx)("select", {
          id: "fr",
          value: g.roleCode,
          onChange: (e) => N("roleCode", e.target.value),
          children: r.map((e) =>
            (0, JSX.jsx)("option", { value: e.code, children: e.name }, e.code),
          ),
        }),
        k &&
          (0, JSX.jsxs)("fieldset", {
            style: { border: 0, padding: 0, margin: 0 },
            children: [
              (0, JSX.jsx)("legend", {
                style: { fontWeight: 600, margin: ".75rem 0 .25rem" },
                children: "Văn phòng được phân công",
              }),
              (0, JSX.jsxs)("div", {
                className: "checks",
                children: [
                  u
                    .filter((e) => e.isActive)
                    .map((e) =>
                      (0, JSX.jsxs)(
                        "label",
                        {
                          children: [
                            (0, JSX.jsx)("input", {
                              type: "checkbox",
                              checked: g.officeIds.includes(e.id),
                              onChange: (t) =>
                                N(
                                  "officeIds",
                                  t.target.checked
                                    ? [...g.officeIds, e.id]
                                    : g.officeIds.filter((t) => t !== e.id),
                                ),
                            }),
                            e.name,
                          ],
                        },
                        e.id,
                      ),
                    ),
                  !u.some((e) => e.isActive) &&
                    (0, JSX.jsx)("span", {
                      className: "field-hint",
                      children:
                        "Chưa có Văn phòng nào. Hãy thêm ở mục Danh mục Văn phòng.",
                    }),
                ],
              }),
            ],
          }),
        !h &&
          (0, JSX.jsxs)(JSX.Fragment, {
            children: [
              (0, JSX.jsx)("label", {
                htmlFor: "fw",
                children: "Mật khẩu tạm thời",
              }),
              (0, JSX.jsx)("input", {
                id: "fw",
                type: "text",
                autoComplete: "off",
                value: g.password,
                onChange: (e) => N("password", e.target.value),
                required: !0,
              }),
              (0, JSX.jsx)("div", {
                className: "field-hint",
                children:
                  "Từ 10 ký tự, gồm cả chữ và số. Người dùng sẽ phải đổi khi đăng nhập lần đầu.",
              }),
            ],
          }),
        (0, JSX.jsxs)("div", {
          className: "foot",
          children: [
            (0, JSX.jsx)("button", {
              type: "button",
              onClick: m,
              children: "Hủy",
            }),
            (0, JSX.jsx)("button", {
              className: "primary",
              disabled: f,
              children: h ? "Lưu thay đổi" : "Tạo tài khoản",
            }),
          ],
        }),
      ],
    }),
  });
}
function d(e) {
  let { user: t, onClose: n, onSaved: i } = e,
    [r, o] = (0, React.useState)(""),
    [d, c] = (0, React.useState)("");
  async function h(e) {
    (e.preventDefault(), c(""));
    try {
      (await (0, request)("/users/".concat(t.id, "/reset-password"), {
        method: "POST",
        body: { password: r },
      }),
        i("Đã đặt lại mật khẩu cho ".concat(t.username)));
    } catch (e) {
      c(e.message);
    }
  }
  return (0, JSX.jsx)("div", {
    className: "modal-bg",
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "Đặt lại mật khẩu",
    children: (0, JSX.jsxs)("form", {
      className: "modal",
      onSubmit: h,
      children: [
        (0, JSX.jsxs)("h2", { children: ["Đặt lại mật khẩu: ", t.username] }),
        d &&
          (0, JSX.jsx)("div", {
            className: "alert error",
            role: "alert",
            children: d,
          }),
        (0, JSX.jsx)("label", {
          htmlFor: "rp",
          children: "Mật khẩu tạm thời mới",
        }),
        (0, JSX.jsx)("input", {
          id: "rp",
          type: "text",
          autoComplete: "off",
          value: r,
          onChange: (e) => o(e.target.value),
          required: !0,
        }),
        (0, JSX.jsx)("div", {
          className: "field-hint",
          children:
            "Mọi phiên đăng nhập hiện tại của tài khoản sẽ bị đăng xuất; người dùng phải đổi mật khẩu khi đăng nhập lại.",
        }),
        (0, JSX.jsxs)("div", {
          className: "foot",
          children: [
            (0, JSX.jsx)("button", {
              type: "button",
              onClick: n,
              children: "Hủy",
            }),
            (0, JSX.jsx)("button", {
              className: "primary",
              children: "Đặt lại mật khẩu",
            }),
          ],
        }),
      ],
    }),
  });
}
function c() {
  var e;
  let t = (0, useCurrentUser)(),
    [n, c] = (0, React.useState)(null),
    [h, u] = (0, React.useState)([]),
    [m, p] = (0, React.useState)(""),
    [g, x] = (0, React.useState)(""),
    [j, v] = (0, React.useState)(1),
    [f, b] = (0, React.useState)(null),
    [k, N] = (0, React.useState)(null),
    [y, C] = (0, React.useState)(""),
    [w, S] = (0, React.useState)(""),
    T = (0, React.useCallback)(() => {
      let e = new URLSearchParams({
        page: String(j),
        ...(m ? { q: m } : {}),
        ...(g ? { role: g } : {}),
      });
      (0, request)("/users?".concat(e))
        .then(c)
        .catch((e) => S(e.message));
    }, [j, m, g]);
  async function H(e, t, n) {
    (S(""), C(""));
    try {
      (await t(), C(n), T());
    } catch (e) {
      S(e.message);
    }
  }
  ((0, React.useEffect)(() => {
    let e = setTimeout(T, 250);
    return () => clearTimeout(e);
  }, [T]),
    (0, React.useEffect)(() => {
      (0, request)("/offices")
        .then(u)
        .catch(() => {});
    }, []));
  let F = n ? Math.max(1, Math.ceil(n.total / n.pageSize)) : 1,
    L = (e) => {
      (b(null), N(null), C(e), S(""), T());
    };
  return (0, JSX.jsxs)(JSX.Fragment, {
    children: [
      (0, JSX.jsxs)("div", {
        className: "page-head",
        children: [
          (0, JSX.jsxs)("div", {
            children: [
              (0, JSX.jsx)("h1", { children: "Người dùng" }),
              (0, JSX.jsx)("p", {
                className: "sub",
                children:
                  "Quản lý tài khoản, vai trò và Văn phòng được phân công.",
              }),
            ],
          }),
          (0, JSX.jsx)("button", {
            className: "primary",
            onClick: () => b("new"),
            children: "Thêm tài khoản",
          }),
        ],
      }),
      y &&
        (0, JSX.jsx)("div", {
          className: "alert success",
          role: "status",
          children: y,
        }),
      w &&
        (0, JSX.jsx)("div", {
          className: "alert error",
          role: "alert",
          children: w,
        }),
      (0, JSX.jsxs)("div", {
        className: "toolbar",
        children: [
          (0, JSX.jsx)("input", {
            "aria-label": "Tìm theo tên hoặc tên đăng nhập",
            placeholder: "Tìm theo tên hoặc tên đăng nhập",
            value: m,
            onChange: (e) => {
              (v(1), p(e.target.value));
            },
          }),
          (0, JSX.jsxs)("select", {
            "aria-label": "Lọc theo vai trò",
            value: g,
            onChange: (e) => {
              (v(1), x(e.target.value));
            },
            children: [
              (0, JSX.jsx)("option", { value: "", children: "Tất cả vai trò" }),
              r.map((e) =>
                (0, JSX.jsx)(
                  "option",
                  { value: e.code, children: e.name },
                  e.code,
                ),
              ),
            ],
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
                    (0, JSX.jsx)("th", { children: "Tên đăng nhập" }),
                    (0, JSX.jsx)("th", { children: "Họ và tên" }),
                    (0, JSX.jsx)("th", { children: "Vai trò" }),
                    (0, JSX.jsx)("th", { children: "Văn phòng" }),
                    (0, JSX.jsx)("th", { children: "Trạng thái" }),
                    (0, JSX.jsx)("th", { children: "Đăng nhập gần nhất" }),
                    (0, JSX.jsx)("th", { children: "Thao tác" }),
                  ],
                }),
              }),
              (0, JSX.jsx)("tbody", {
                children:
                  null == n
                    ? void 0
                    : n.items.map((e) =>
                        (0, JSX.jsxs)(
                          "tr",
                          {
                            children: [
                              (0, JSX.jsx)("td", { children: e.username }),
                              (0, JSX.jsx)("td", { children: e.fullName }),
                              (0, JSX.jsx)("td", { children: e.roleName }),
                              (0, JSX.jsx)("td", {
                                children:
                                  e.offices.map((e) => e.name).join(", ") ||
                                  "–",
                              }),
                              (0, JSX.jsxs)("td", {
                                children: [
                                  e.isActive
                                    ? e.isLocked
                                      ? (0, JSX.jsx)("span", {
                                          className: "badge warn",
                                          children: "Tạm khóa",
                                        })
                                      : (0, JSX.jsx)("span", {
                                          className: "badge ok",
                                          children: "Hoạt động",
                                        })
                                    : (0, JSX.jsx)("span", {
                                        className: "badge bad",
                                        children: "Đã khóa",
                                      }),
                                  e.mustChangePassword &&
                                    (0, JSX.jsxs)(JSX.Fragment, {
                                      children: [
                                        " ",
                                        (0, JSX.jsx)("span", {
                                          className: "badge",
                                          children: "Chờ đổi mật khẩu",
                                        }),
                                      ],
                                    }),
                                ],
                              }),
                              (0, JSX.jsx)("td", {
                                children:
                                  (0, formatTime)(e.lastLoginAt) ||
                                  "Chưa đăng nhập",
                              }),
                              (0, JSX.jsxs)("td", {
                                style: { whiteSpace: "nowrap" },
                                children: [
                                  (0, JSX.jsx)("button", {
                                    onClick: () => b(e),
                                    children: "Sửa",
                                  }),
                                  " ",
                                  (0, JSX.jsx)("button", {
                                    onClick: () => N(e),
                                    children: "Đặt lại mật khẩu",
                                  }),
                                  " ",
                                  e.isLocked &&
                                    (0, JSX.jsxs)(JSX.Fragment, {
                                      children: [
                                        (0, JSX.jsx)("button", {
                                          onClick: () =>
                                            H(
                                              e,
                                              () =>
                                                (0, request)(
                                                  "/users/".concat(
                                                    e.id,
                                                    "/unlock",
                                                  ),
                                                  {
                                                    method: "POST",
                                                  },
                                                ),
                                              "Đã mở khóa tài khoản",
                                            ),
                                          children: "Mở khóa",
                                        }),
                                        " ",
                                      ],
                                    }),
                                  e.id !== t.id &&
                                    (0, JSX.jsx)("button", {
                                      className: e.isActive ? "danger" : "",
                                      onClick: () => {
                                        (!e.isActive ||
                                          window.confirm(
                                            "Khóa tài khoản ".concat(
                                              e.username,
                                              "? Người dùng sẽ bị đăng xuất ngay.",
                                            ),
                                          )) &&
                                          H(
                                            e,
                                            () =>
                                              (0, request)(
                                                "/users/".concat(e.id),
                                                {
                                                  method: "PATCH",
                                                  body: {
                                                    isActive: !e.isActive,
                                                  },
                                                },
                                              ),
                                            e.isActive
                                              ? "Đã khóa tài khoản"
                                              : "Đã kích hoạt lại tài khoản",
                                          );
                                      },
                                      children: e.isActive
                                        ? "Khóa"
                                        : "Kích hoạt",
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
          n &&
            !n.items.length &&
            (0, JSX.jsx)("div", {
              className: "empty",
              children: "Không có tài khoản phù hợp.",
            }),
        ],
      }),
      (0, JSX.jsxs)("div", {
        className: "pager",
        children: [
          (0, JSX.jsx)("button", {
            disabled: j <= 1,
            onClick: () => v((e) => e - 1),
            children: "Trước",
          }),
          (0, JSX.jsxs)("span", {
            children: [
              "Trang ",
              j,
              "/",
              F,
              " · ",
              null != (e = null == n ? void 0 : n.total) ? e : 0,
              " tài khoản",
            ],
          }),
          (0, JSX.jsx)("button", {
            disabled: j >= F,
            onClick: () => v((e) => e + 1),
            children: "Sau",
          }),
        ],
      }),
      f &&
        (0, JSX.jsx)(o, {
          user: "new" === f ? null : f,
          offices: h,
          onClose: () => b(null),
          onSaved: L,
        }),
      k && (0, JSX.jsx)(d, { user: k, onClose: () => N(null), onSaved: L }),
    ],
  });
}
export { c as default };
