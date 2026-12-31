"use client";
// Phục dựng từ mô-đun 9275 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import Link from "next/link";
import { useCurrentUser, hasPermission } from "./shared/session.js";
import { useCatalogs, Message, Select, Pager, Modal } from "./shared/ui.js";
import { request, formatTime } from "./shared/api.js";
import {
  alertHandling,
  issuerType,
  formatKm,
  formatDate,
} from "./shared/labels.js";
function o() {
  let e = (0, useCurrentUser)(),
    t = (0, useCatalogs)(),
    [n, l] = (0, React.useState)("sap_het_han"),
    [o, u] = (0, React.useState)(""),
    [m, p] = (0, React.useState)(""),
    [x, j] = (0, React.useState)(1),
    [g, b] = (0, React.useState)(null),
    [v, N] = (0, React.useState)(""),
    [_, C] = (0, React.useState)(""),
    [f, y] = (0, React.useState)(null),
    [H, A] = (0, React.useState)("DA_DON_DOC"),
    [k, w] = (0, React.useState)("");
  (0, React.useEffect)(() => {
    let e = new URLSearchParams(window.location.search).get("bucket");
    "da_het_han" === e && l(e);
  }, []);
  let [T, S] = (0, React.useState)(""),
    [U, D] = (0, React.useState)([]),
    E = (0, React.useCallback)(() => {
      let e = new URLSearchParams({
        bucket: n,
        page: String(x),
        ...(o ? { officeId: o } : {}),
        ...(m ? { handling: m } : {}),
      });
      (0, request)("/alerts?".concat(e))
        .then(b)
        .catch((e) => N(e.message));
    }, [n, o, m, x]);
  async function O(e) {
    (e.preventDefault(), N(""));
    try {
      (await (0, request)("/alerts/".concat(f.alertId), {
        method: "PATCH",
        body: { handlingStatus: H, note: k },
      }),
        y(null),
        C("Đã ghi nhận xử lý cảnh báo"),
        E());
    } catch (e) {
      N(e.message);
    }
  }
  async function L(e) {
    (e.preventDefault(), N(""), C(""));
    try {
      let e = await (0, request)("/alerts/settings", {
        method: "PATCH",
        body: {
          thresholds: T.split(/[,\s]+/)
            .filter(Boolean)
            .map(Number),
        },
      });
      (D(e.thresholds),
        S(e.thresholds.join(", ")),
        C("Đã cập nhật mốc cảnh báo"),
        E());
    } catch (e) {
      N(e.message);
    }
  }
  return (
    (0, React.useEffect)(() => {
      E();
    }, [E]),
    (0, React.useEffect)(() => {
      (0, request)("/alerts/settings")
        .then((e) => {
          (D(e.thresholds), S(e.thresholds.join(", ")));
        })
        .catch(() => {});
    }, []),
    (0, JSX.jsxs)(JSX.Fragment, {
      children: [
        (0, JSX.jsx)("div", {
          className: "page-head",
          children: (0, JSX.jsxs)("div", {
            children: [
              (0, JSX.jsx)("h1", { children: "Cảnh báo thời hạn giấy phép" }),
              (0, JSX.jsxs)("p", {
                className: "sub",
                children: [
                  "Mốc cảnh báo hiện hành: ",
                  U.map((e) => "".concat(e, " ngày")).join(", "),
                  " trước khi hết hạn, và quá hạn. Cảnh báo không làm thay đổi hiệu lực giấy phép.",
                ],
              }),
            ],
          }),
        }),
        (0, JSX.jsx)(Message, { error: v, ok: _ }),
        (0, JSX.jsxs)("div", {
          className: "toolbar",
          children: [
            (0, JSX.jsx)("button", {
              className: "sap_het_han" === n ? "primary" : "",
              onClick: () => {
                (l("sap_het_han"), j(1));
              },
              children: "Sắp hết hạn",
            }),
            (0, JSX.jsx)("button", {
              className: "da_het_han" === n ? "primary" : "",
              onClick: () => {
                (l("da_het_han"), j(1));
              },
              children: "Đã hết hạn",
            }),
            (0, JSX.jsx)(Select, {
              value: o,
              onChange: (e) => {
                (u(e), j(1));
              },
              items: t.offices,
              placeholder: "Tất cả Văn phòng",
            }),
            (0, JSX.jsxs)("select", {
              "aria-label": "Tình trạng xử lý",
              value: m,
              onChange: (e) => {
                (p(e.target.value), j(1));
              },
              children: [
                (0, JSX.jsx)("option", {
                  value: "",
                  children: "Mọi tình trạng xử lý",
                }),
                Object.entries(alertHandling).map((e) => {
                  let [t, n] = e;
                  return (0, JSX.jsx)("option", { value: t, children: n }, t);
                }),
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
                      (0, JSX.jsx)("th", { children: "Giấy phép" }),
                      (0, JSX.jsx)("th", {
                        children: "Đơn vị thi công / Công trình",
                      }),
                      (0, JSX.jsx)("th", { children: "Tuyến, lý trình" }),
                      (0, JSX.jsx)("th", { children: "Hạn" }),
                      (0, JSX.jsx)("th", { children: "Văn phòng phụ trách" }),
                      (0, JSX.jsx)("th", { children: "Xử lý cảnh báo" }),
                      (0, JSX.jsx)("th", {}),
                    ],
                  }),
                }),
                (0, JSX.jsx)("tbody", {
                  children:
                    null == g
                      ? void 0
                      : g.items.map((t) => {
                          let n;
                          return (0, JSX.jsxs)(
                            "tr",
                            {
                              children: [
                                (0, JSX.jsxs)("td", {
                                  children: [
                                    (0, JSX.jsx)(Link, {
                                      href: "/permits/".concat(t.permitId),
                                      children: t.permitNo,
                                    }),
                                    (0, JSX.jsx)("div", {
                                      className: "sub",
                                      children: issuerType[t.issuerType],
                                    }),
                                  ],
                                }),
                                (0, JSX.jsxs)("td", {
                                  children: [
                                    t.organizationName,
                                    (0, JSX.jsx)("div", {
                                      className: "sub",
                                      children: t.workName,
                                    }),
                                  ],
                                }),
                                (0, JSX.jsxs)("td", {
                                  children: [
                                    t.routeCode,
                                    (0, JSX.jsxs)("div", {
                                      className: "sub",
                                      children: [
                                        (0, formatKm)(t.kmStartM),
                                        " – ",
                                        (0, formatKm)(t.kmEndM),
                                      ],
                                    }),
                                  ],
                                }),
                                (0, JSX.jsxs)("td", {
                                  children: [
                                    (0, formatDate)(t.effectiveEndDate),
                                    (0, JSX.jsx)("div", {
                                      children: (0, JSX.jsx)("span", {
                                        className: "badge ".concat(
                                          t.daysLeft < 0 ? "bad" : "warn",
                                        ),
                                        children:
                                          t.daysLeft < 0
                                            ? "Quá ".concat(
                                                -t.daysLeft,
                                                " ngày",
                                              )
                                            : "Còn ".concat(
                                                t.daysLeft,
                                                " ngày",
                                              ),
                                      }),
                                    }),
                                  ],
                                }),
                                (0, JSX.jsx)("td", { children: t.officeName }),
                                (0, JSX.jsxs)("td", {
                                  children: [
                                    alertHandling[t.handlingStatus],
                                    t.note &&
                                      (0, JSX.jsx)("div", {
                                        className: "sub",
                                        children: t.note,
                                      }),
                                    t.handledAt &&
                                      (0, JSX.jsx)("div", {
                                        className: "sub",
                                        children: (0, formatTime)(t.handledAt),
                                      }),
                                  ],
                                }),
                                (0, JSX.jsx)("td", {
                                  children:
                                    (0, hasPermission)(e, "alert.handle") &&
                                    t.alertId &&
                                    ((n = t.officeId),
                                    !e.isOfficeScoped ||
                                      e.officeIds.includes(n)) &&
                                    (0, JSX.jsx)("button", {
                                      onClick: () => {
                                        var e;
                                        (y(t),
                                          A(
                                            "CHUA_XU_LY" === t.handlingStatus
                                              ? "DA_DON_DOC"
                                              : t.handlingStatus,
                                          ),
                                          w(null != (e = t.note) ? e : ""));
                                      },
                                      children: "Xử lý",
                                    }),
                                }),
                              ],
                            },
                            t.permitId,
                          );
                        }),
                }),
              ],
            }),
            g &&
              !g.items.length &&
              (0, JSX.jsx)("div", {
                className: "empty",
                children: "Không có giấy phép thuộc diện này.",
              }),
          ],
        }),
        g &&
          (0, JSX.jsx)(Pager, {
            page: x,
            total: g.total,
            pageSize: g.pageSize,
            onPage: j,
          }),
        (0, hasPermission)(e, "system.config") &&
          (0, JSX.jsxs)("form", {
            className: "card",
            style: { marginTop: "1rem", maxWidth: 520 },
            onSubmit: L,
            children: [
              (0, JSX.jsx)("h2", {
                children: "Cấu hình mốc cảnh báo (số ngày trước khi hết hạn)",
              }),
              (0, JSX.jsx)("label", {
                htmlFor: "th",
                children: "Các mốc, cách nhau bằng dấu phẩy",
              }),
              (0, JSX.jsx)("input", {
                id: "th",
                value: T,
                onChange: (e) => S(e.target.value),
              }),
              (0, JSX.jsx)("div", {
                style: { marginTop: ".5rem" },
                children: (0, JSX.jsx)("button", {
                  className: "primary",
                  children: "Lưu mốc cảnh báo",
                }),
              }),
            ],
          }),
        f &&
          (0, JSX.jsx)(Modal, {
            title: "Xử lý cảnh báo: ".concat(f.permitNo),
            onClose: () => y(null),
            children: (0, JSX.jsxs)("form", {
              onSubmit: O,
              children: [
                (0, JSX.jsx)("label", {
                  htmlFor: "hs",
                  children: "Tình trạng xử lý",
                }),
                (0, JSX.jsx)("select", {
                  id: "hs",
                  value: H,
                  onChange: (e) => A(e.target.value),
                  children: Object.entries(alertHandling).map((e) => {
                    let [t, n] = e;
                    return (0, JSX.jsx)("option", { value: t, children: n }, t);
                  }),
                }),
                (0, JSX.jsx)("label", { htmlFor: "hn", children: "Ghi chú" }),
                (0, JSX.jsx)("textarea", {
                  id: "hn",
                  rows: 3,
                  value: k,
                  onChange: (e) => w(e.target.value),
                }),
                (0, JSX.jsxs)("div", {
                  className: "foot",
                  children: [
                    (0, JSX.jsx)("button", {
                      type: "button",
                      onClick: () => y(null),
                      children: "Hủy",
                    }),
                    (0, JSX.jsx)("button", {
                      className: "primary",
                      children: "Lưu",
                    }),
                  ],
                }),
              ],
            }),
          }),
      ],
    })
  );
}
export { o as default };
