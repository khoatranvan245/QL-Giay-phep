"use client";
// Phục dựng từ mô-đun 2001 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as React from "react";
/** @type {import('react').Context<any>} */
let s = (0, React.createContext)(null),
  n = () => (0, React.useContext)(s),
  i = (e, a) => e.permissions.includes(a);
export { i as hasPermission, s as UserContext, n as useCurrentUser };
