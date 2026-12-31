"use client";
// Phục dựng từ mô-đun 5661 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import { useCurrentUser } from "./shared/session.js";
import { PermitForm } from "./shared/permit-form.js";
function p() {
  let n = (0, useCurrentUser)();
  return (0, JSX.jsxs)(JSX.Fragment, {
    children: [
      (0, JSX.jsx)("div", {
        className: "page-head",
        children: (0, JSX.jsxs)("div", {
          children: [
            (0, JSX.jsx)("h1", { children: "Thêm giấy phép thi công" }),
            (0, JSX.jsx)("p", {
              className: "sub",
              children: n.permissions.includes("permit.confirm")
                ? "Giấy phép do Phòng nhập được xác nhận ngay."
                : "Giấy phép do Văn phòng nhập sẽ chờ Phòng QL,TCGT xác nhận.",
            }),
          ],
        }),
      }),
      (0, JSX.jsx)(PermitForm, { me: n }),
    ],
  });
}
export { p as default };
