"use client";
// Phục dựng từ mô-đun 5403 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import * as Navigation from "next/navigation";
import { useCurrentUser } from "./shared/session.js";
import { request } from "./shared/api.js";
import { PermitForm } from "./shared/permit-form.js";
function h() {
  let e = (0, useCurrentUser)(),
    { id: s } = (0, Navigation.useParams)(),
    [a, h] = (0, React.useState)(null),
    [d, u] = (0, React.useState)("");
  return ((0, React.useEffect)(() => {
    (0, request)("/permits/".concat(s))
      .then(h)
      .catch((e) => u(e.message));
  }, [s]),
  d)
    ? (0, JSX.jsx)("div", { className: "alert error", children: d })
    : a
      ? (0, JSX.jsxs)(JSX.Fragment, {
          children: [
            (0, JSX.jsx)("div", {
              className: "page-head",
              children: (0, JSX.jsx)("div", {
                children: (0, JSX.jsxs)("h1", {
                  children: ["Sửa giấy phép ", a.permitNo],
                }),
              }),
            }),
            (0, JSX.jsx)(PermitForm, { me: e, permit: a }),
          ],
        })
      : (0, JSX.jsx)("p", { className: "sub", children: "Đang tải…" });
}
export { h as default };
