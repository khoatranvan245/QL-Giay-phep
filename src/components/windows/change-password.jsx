"use client";
// Phục dựng từ mô-đun 2897 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import * as Navigation from "next/navigation";
import { useCurrentUser } from "./shared/session.js";
import { request } from "./shared/api.js";
function l() {
  let e = (0, useCurrentUser)();
  (0, Navigation.useRouter)();
  let [t, a] = (0, React.useState)(""),
    [l, u] = (0, React.useState)(""),
    [d, c] = (0, React.useState)(""),
    [h, m] = (0, React.useState)(""),
    [p, v] = (0, React.useState)(!1);
  async function g(e) {
    if ((e.preventDefault(), m(""), l !== d))
      return void m("Hai lần nhập mật khẩu mới không khớp");
    v(!0);
    try {
      (await (0, request)("/auth/change-password", {
        method: "POST",
        body: { currentPassword: t, newPassword: l },
      }),
        (window.location.href = "/dashboard"));
    } catch (e) {
      (m(e.message), v(!1));
    }
  }
  return (0, JSX.jsxs)(JSX.Fragment, {
    children: [
      (0, JSX.jsx)("div", {
        className: "page-head",
        children: (0, JSX.jsx)("div", {
          children: (0, JSX.jsx)("h1", { children: "Đổi mật khẩu" }),
        }),
      }),
      e.mustChangePassword &&
        (0, JSX.jsx)("div", {
          className: "alert info",
          children: "Bạn cần đổi mật khẩu trước khi sử dụng hệ thống.",
        }),
      (0, JSX.jsxs)("form", {
        className: "card",
        style: { maxWidth: 460 },
        onSubmit: g,
        children: [
          h &&
            (0, JSX.jsx)("div", {
              className: "alert error",
              role: "alert",
              children: h,
            }),
          (0, JSX.jsx)("label", {
            htmlFor: "c",
            children: "Mật khẩu hiện tại",
          }),
          (0, JSX.jsx)("input", {
            id: "c",
            type: "password",
            autoComplete: "current-password",
            value: t,
            onChange: (e) => a(e.target.value),
            required: !0,
          }),
          (0, JSX.jsx)("label", { htmlFor: "n", children: "Mật khẩu mới" }),
          (0, JSX.jsx)("input", {
            id: "n",
            type: "password",
            autoComplete: "new-password",
            value: l,
            onChange: (e) => u(e.target.value),
            required: !0,
          }),
          (0, JSX.jsx)("div", {
            className: "field-hint",
            children: "Từ 10 ký tự, gồm cả chữ và số.",
          }),
          (0, JSX.jsx)("label", {
            htmlFor: "a",
            children: "Nhập lại mật khẩu mới",
          }),
          (0, JSX.jsx)("input", {
            id: "a",
            type: "password",
            autoComplete: "new-password",
            value: d,
            onChange: (e) => c(e.target.value),
            required: !0,
          }),
          (0, JSX.jsx)("div", {
            style: { marginTop: "1rem" },
            children: (0, JSX.jsx)("button", {
              className: "primary",
              disabled: p,
              children: "Lưu mật khẩu mới",
            }),
          }),
        ],
      }),
    ],
  });
}
export { l as default };
