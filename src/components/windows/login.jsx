"use client";
// Phục dựng từ mô-đun 5404 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import * as Navigation from "next/navigation";
import { request } from "./shared/api.js";
function i() {
  let e = (0, Navigation.useRouter)(),
    [t, a] = (0, React.useState)(""),
    [i, l] = (0, React.useState)(""),
    [u, c] = (0, React.useState)(""),
    [d, h] = (0, React.useState)(!1);
  async function m(a) {
    (a.preventDefault(), h(!0), c(""));
    try {
      (await (0, request)("/auth/login", {
        method: "POST",
        body: { username: t.trim(), password: i },
      }),
        window.location.replace("/dashboard"));
    } catch (e) {
      (c(e.message), h(!1));
    }
  }
  return (0, JSX.jsx)("div", {
    className: "login-wrap",
    children: (0, JSX.jsxs)("form", {
      className: "login-card",
      onSubmit: m,
      children: [
        (0, JSX.jsx)("h1", { children: "Quản lý giấy phép thi công" }),
        (0, JSX.jsx)("p", {
          className: "sub",
          children: "Khu Quản lý đường bộ III",
        }),
        u &&
          (0, JSX.jsx)("div", {
            className: "alert error",
            role: "alert",
            children: u,
          }),
        (0, JSX.jsx)("label", { htmlFor: "u", children: "Tên đăng nhập" }),
        (0, JSX.jsx)("input", {
          id: "u",
          autoComplete: "username",
          value: t,
          onChange: (e) => a(e.target.value),
          required: !0,
          autoFocus: !0,
        }),
        (0, JSX.jsx)("label", { htmlFor: "p", children: "Mật khẩu" }),
        (0, JSX.jsx)("input", {
          id: "p",
          type: "password",
          autoComplete: "current-password",
          value: i,
          onChange: (e) => l(e.target.value),
          required: !0,
        }),
        (0, JSX.jsx)("button", {
          className: "primary",
          style: { width: "100%", marginTop: "1.25rem" },
          disabled: d,
          children: d ? "Đang đăng nhập…" : "Đăng nhập",
        }),
      ],
    }),
  });
}
export { i as default };
