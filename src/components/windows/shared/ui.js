"use client";
// Phục dựng từ mô-đun 5976 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import { request } from "./api.js";
function i(e) {
  var t;
  let { map: a, k: s } = e,
    [l, i] = null != (t = a[s]) ? t : [s, ""];
  return (0, JSX.jsx)("span", { className: "badge ".concat(i), children: l });
}
function r(e) {
  let { page: t, total: a, pageSize: s, onPage: l } = e,
    i = Math.max(1, Math.ceil(a / s));
  return (0, JSX.jsxs)("div", {
    className: "pager",
    children: [
      (0, JSX.jsx)("button", {
        disabled: t <= 1,
        onClick: () => l(t - 1),
        children: "Trước",
      }),
      (0, JSX.jsxs)("span", {
        children: ["Trang ", t, "/", i, " · ", a, " bản ghi"],
      }),
      (0, JSX.jsx)("button", {
        disabled: t >= i,
        onClick: () => l(t + 1),
        children: "Sau",
      }),
    ],
  });
}
function c(e) {
  let { title: t, onClose: a, children: l } = e;
  return (
    (0, React.useEffect)(() => {
      let e = (e) => "Escape" === e.key && a();
      return (
        window.addEventListener("keydown", e),
        () => window.removeEventListener("keydown", e)
      );
    }, [a]),
    (0, JSX.jsx)("div", {
      className: "modal-bg",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": t,
      children: (0, JSX.jsxs)("div", {
        className: "modal",
        children: [(0, JSX.jsx)("h2", { children: t }), l],
      }),
    })
  );
}
function o(e) {
  let { error: t, ok: a } = e;
  return (0, JSX.jsxs)(JSX.Fragment, {
    children: [
      t &&
        (0, JSX.jsx)("div", {
          className: "alert error",
          role: "alert",
          children: t,
        }),
      a &&
        (0, JSX.jsx)("div", {
          className: "alert success",
          role: "status",
          children: a,
        }),
    ],
  });
}
function d() {
  let [e, t] = (0, React.useState)({
      routes: [],
      authorities: [],
      organizations: [],
      jurisdictions: [],
      offices: [],
    }),
    [a, n] = (0, React.useState)(0);
  return (
    (0, React.useEffect)(() => {
      Promise.all(
        ["routes", "authorities", "organizations", "jurisdictions"].map((e) =>
          (0, request)("/catalogs/".concat(e)).catch(() => []),
        ),
      ).then((e) => {
        let [a, n, s, i] = e;
        return (0, request)("/offices")
          .catch(() => [])
          .then((e) =>
            t({
              routes: a,
              authorities: n,
              organizations: s,
              jurisdictions: i,
              offices: e.filter((e) => !1 !== e.isActive),
            }),
          );
      });
    }, [a]),
    { ...e, reload: () => n((e) => e + 1) }
  );
}
let h = (e) => {
  let {
    id: t,
    value: a,
    onChange: s,
    items: l,
    placeholder: i,
    disabled: r,
  } = e;
  return (0, JSX.jsxs)("select", {
    id: t,
    value: a,
    onChange: (e) => s(e.target.value),
    disabled: r,
    children: [
      (0, JSX.jsx)("option", { value: "", children: i }),
      l.map((e) =>
        (0, JSX.jsxs)(
          "option",
          {
            value: e.id,
            children: [e.code ? "".concat(e.code, " – ") : "", e.name],
          },
          e.id,
        ),
      ),
    ],
  });
};
function u(e) {
  let { items: t, empty: a = "Chưa có dữ liệu", href: s } = e,
    l = Math.max(1, ...t.map((e) => e.n));
  return t.length
    ? (0, JSX.jsx)("div", {
        className: "bars",
        role: "list",
        children: t.map((e, t) =>
          (0, JSX.jsxs)(
            "div",
            {
              className: "bar-row",
              role: "listitem",
              children: [
                (0, JSX.jsx)("div", {
                  className: "bar-label",
                  title: e.label,
                  children:
                    s && e.key && s(e.key)
                      ? (0, JSX.jsx)("a", { href: s(e.key), children: e.label })
                      : e.label,
                }),
                (0, JSX.jsx)("div", {
                  className: "bar-track",
                  children: (0, JSX.jsx)("div", {
                    className: "bar-fill",
                    style: { width: "".concat((e.n / l) * 100, "%") },
                  }),
                }),
                (0, JSX.jsx)("div", { className: "bar-n", children: e.n }),
              ],
            },
            t,
          ),
        ),
      })
    : (0, JSX.jsx)("p", { className: "sub", children: a });
}
function m(e) {
  let { items: t } = e,
    a = Math.max(1, ...t.map((e) => e.n));
  return t.length
    ? (0, JSX.jsx)("div", {
        className: "cols",
        role: "img",
        "aria-label": "Biểu đồ số giấy phép theo tháng cấp",
        children: t.map((e) =>
          (0, JSX.jsxs)(
            "div",
            {
              className: "col",
              title: "".concat(e.label, ": ").concat(e.n),
              children: [
                (0, JSX.jsx)("div", { className: "col-n", children: e.n }),
                (0, JSX.jsx)("div", {
                  className: "col-bar",
                  style: {
                    height: "".concat(Math.max(4, (e.n / a) * 100), "px"),
                  },
                }),
                (0, JSX.jsx)("div", {
                  className: "col-l",
                  children: e.label.slice(2),
                }),
              ],
            },
            e.label,
          ),
        ),
      })
    : (0, JSX.jsx)("p", { className: "sub", children: "Chưa có dữ liệu" });
}
export {
  i as Badge,
  h as Select,
  u as BarChart,
  c as Modal,
  o as Message,
  m as MonthlyChart,
  r as Pager,
  d as useCatalogs,
};
