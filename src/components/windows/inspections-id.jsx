"use client";
// Phục dựng từ mô-đun 579 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import Link from "next/link";
import * as Navigation from "next/navigation";
import { useCurrentUser, hasPermission } from "./shared/session.js";
import { request, upload, formatTime } from "./shared/api.js";
import { Badge, Message, Modal } from "./shared/ui.js";
import {
  inspectionStatus,
  formatDate,
  formatKm,
  findingStatus,
} from "./shared/labels.js";
function u() {
  let e = (0, useCurrentUser)(),
    { id: t } = (0, Navigation.useParams)(),
    [n, s] = (0, React.useState)(null),
    [u, m] = (0, React.useState)(""),
    [p, x] = (0, React.useState)(""),
    [g, j] = (0, React.useState)(null),
    [b, f] = (0, React.useState)(""),
    [N, C] = (0, React.useState)({
      description: "",
      requirement: "",
      dueDate: "",
    }),
    [v, y] = (0, React.useState)(!1),
    H = (0, React.useRef)(null),
    k = (0, React.useRef)(null),
    [_, A] = (0, React.useState)(!1),
    T = (0, React.useCallback)(
      () =>
        (0, request)("/inspections/".concat(t))
          .then(s)
          .catch((e) => m(e.message)),
      [t],
    );
  if (
    ((0, React.useEffect)(() => {
      T();
    }, [T]),
    !n)
  )
    return u
      ? (0, JSX.jsx)("div", { className: "alert error", children: u })
      : (0, JSX.jsx)("p", { className: "sub", children: "Đang tải…" });
  let w = !e.isOfficeScoped || e.officeIds.includes(n.officeId),
    U = (0, hasPermission)(e, "inspection.write") && w,
    D = async (e, t) => {
      (m(""), x(""));
      try {
        (await e(), x(t), await T());
      } catch (e) {
        m(e.message);
      }
    };
  async function P(e, n, a) {
    var i, s;
    let c = null == (s = e.current) || null == (i = s.files) ? void 0 : i[0];
    if (c) {
      (A(!0), m(""), x(""));
      try {
        (await (0, upload)("/inspections/".concat(t, "/files"), c, {
          kind: n,
          ...(a ? { findingId: a } : {}),
        }),
          x("Đã tải tệp lên"),
          await T());
      } catch (e) {
        m(e.message);
      }
      (A(!1), e.current && (e.current.value = ""));
    }
  }
  async function S(e) {
    (e.preventDefault(),
      await D(
        () =>
          (0, request)("/findings/".concat(g.id, "/remediations"), {
            method: "POST",
            body: { result: b },
          }),
        "Đã báo kết quả khắc phục, chờ Phòng xác nhận",
      ),
      j(null),
      f(""));
  }
  let E = n.files.filter((e) => "ANH" === e.kind),
    F = n.files.filter((e) => "BIEN_BAN" === e.kind),
    K = (e, t) =>
      (0, JSX.jsxs)("tr", {
        children: [
          (0, JSX.jsx)("th", { style: { width: "38%" }, children: e }),
          (0, JSX.jsx)("td", { children: t || "–" }),
        ],
      });
  return (0, JSX.jsxs)(JSX.Fragment, {
    children: [
      (0, JSX.jsxs)("div", {
        className: "page-head",
        children: [
          (0, JSX.jsxs)("div", {
            children: [
              (0, JSX.jsxs)("h1", { children: ["Đợt kiểm tra ", n.code] }),
              (0, JSX.jsxs)("p", {
                className: "sub",
                children: [
                  (0, JSX.jsx)(Badge, { map: inspectionStatus, k: n.status }),
                  " · ",
                  n.officeName,
                ],
              }),
            ],
          }),
          U &&
            "CHUA_KIEM_TRA" === n.status &&
            (0, JSX.jsx)("button", {
              className: "primary",
              onClick: () =>
                D(
                  () =>
                    (0, request)("/inspections/".concat(t), {
                      method: "PATCH",
                      body: { status: "DA_KIEM_TRA", version: n.version },
                    }),
                  "Đã chuyển sang Đã kiểm tra",
                ),
              children: "Đánh dấu đã kiểm tra",
            }),
        ],
      }),
      (0, JSX.jsx)(Message, { error: u, ok: p }),
      (0, JSX.jsx)("div", {
        className: "card table-wrap",
        children: (0, JSX.jsx)("table", {
          children: (0, JSX.jsxs)("tbody", {
            children: [
              K(
                "Giấy phép",
                (0, JSX.jsxs)(Link, {
                  href: "/permits/".concat(n.permitId),
                  children: [
                    n.permitNo,
                    " – ",
                    n.organizationName,
                    " – ",
                    n.workName,
                  ],
                }),
              ),
              K("Ngày kiểm tra", (0, formatDate)(n.inspectDate)),
              K("Địa điểm", n.location),
              K(
                "Lý trình",
                null != n.kmFromM
                  ? ""
                      .concat((0, formatKm)(n.kmFromM), " – ")
                      .concat((0, formatKm)(n.kmToM))
                  : "",
              ),
              K("Người thực hiện kiểm tra", n.inspectors),
              K("Nội dung kiểm tra", n.content),
              K("Tình trạng thi công thực tế", n.actualStatus),
              K("Chấp hành điều kiện giấy phép", n.compliance),
              K("Kết quả kiểm tra", n.result),
            ],
          }),
        }),
      }),
      (0, JSX.jsxs)("div", {
        className: "card",
        style: { marginTop: "1rem" },
        children: [
          (0, JSX.jsxs)("div", {
            className: "page-head",
            style: { marginBottom: ".5rem" },
            children: [
              (0, JSX.jsx)("h2", {
                style: { margin: 0 },
                children: "Tồn tại, vi phạm và khắc phục",
              }),
              U &&
                (0, JSX.jsx)("button", {
                  onClick: () => y(!0),
                  children: "Thêm tồn tại",
                }),
            ],
          }),
          !n.findings.length &&
            (0, JSX.jsx)("p", {
              className: "sub",
              children: "Không phát hiện tồn tại.",
            }),
          n.findings.map((t) =>
            (0, JSX.jsxs)(
              "div",
              {
                className: "card",
                style: { marginBottom: ".75rem" },
                children: [
                  (0, JSX.jsxs)("p", {
                    style: { margin: 0 },
                    children: [
                      (0, JSX.jsx)("strong", { children: t.description }),
                      " ",
                      (0, JSX.jsx)(Badge, { map: findingStatus, k: t.status }),
                      t.overdue &&
                        (0, JSX.jsxs)(JSX.Fragment, {
                          children: [
                            " ",
                            (0, JSX.jsx)("span", {
                              className: "badge bad",
                              children: "Quá hạn khắc phục",
                            }),
                          ],
                        }),
                    ],
                  }),
                  (0, JSX.jsxs)("p", {
                    className: "sub",
                    style: { margin: ".25rem 0" },
                    children: [
                      "Yêu cầu: ",
                      t.requirement || "–",
                      " · Thời hạn: ",
                      (0, formatDate)(t.dueDate) || "chưa đặt",
                    ],
                  }),
                  t.remediations.map((e) =>
                    (0, JSX.jsxs)(
                      "p",
                      {
                        style: { margin: ".25rem 0" },
                        children: [
                          "↳ ",
                          (0, formatTime)(e.reportedAt),
                          " – ",
                          e.reportedByName,
                          ": ",
                          e.result,
                          e.verifiedAt &&
                            (0, JSX.jsxs)("span", {
                              className: "sub",
                              children: [
                                " (đã xác nhận bởi ",
                                e.verifiedByName,
                                ")",
                              ],
                            }),
                        ],
                      },
                      e.id,
                    ),
                  ),
                  (0, JSX.jsxs)("div", {
                    style: {
                      display: "flex",
                      gap: ".5rem",
                      flexWrap: "wrap",
                      marginTop: ".5rem",
                    },
                    children: [
                      U &&
                        ["CAN_KHAC_PHUC", "CHUA_KHAC_PHUC"].includes(
                          t.status,
                        ) &&
                        (0, JSX.jsx)("button", {
                          onClick: () =>
                            D(
                              () =>
                                (0, request)("/findings/".concat(t.id), {
                                  method: "PATCH",
                                  body: { status: "DANG_KHAC_PHUC" },
                                }),
                              "Đã chuyển sang Đang khắc phục",
                            ),
                          children: "Bắt đầu khắc phục",
                        }),
                      U &&
                        [
                          "CAN_KHAC_PHUC",
                          "DANG_KHAC_PHUC",
                          "CHUA_KHAC_PHUC",
                        ].includes(t.status) &&
                        (0, JSX.jsx)("button", {
                          onClick: () => {
                            (j(t), f(""));
                          },
                          children: "Báo kết quả khắc phục",
                        }),
                      (0, hasPermission)(e, "inspection.verify") &&
                        "DA_KHAC_PHUC" === t.status &&
                        (0, JSX.jsxs)(JSX.Fragment, {
                          children: [
                            (0, JSX.jsx)("button", {
                              className: "primary",
                              onClick: () =>
                                D(
                                  () =>
                                    (0, request)(
                                      "/findings/".concat(t.id, "/verify"),
                                      {
                                        method: "POST",
                                        body: { accept: !0 },
                                      },
                                    ),
                                  "Đã xác nhận hoàn thành xử lý",
                                ),
                              children: "Xác nhận hoàn thành",
                            }),
                            (0, JSX.jsx)("button", {
                              className: "danger",
                              onClick: () =>
                                D(
                                  () =>
                                    (0, request)(
                                      "/findings/".concat(t.id, "/verify"),
                                      {
                                        method: "POST",
                                        body: { accept: !1 },
                                      },
                                    ),
                                  "Đã yêu cầu khắc phục lại",
                                ),
                              children: "Yêu cầu khắc phục lại",
                            }),
                          ],
                        }),
                    ],
                  }),
                ],
              },
              t.id,
            ),
          ),
        ],
      }),
      (0, JSX.jsxs)("div", {
        className: "card",
        style: { marginTop: "1rem" },
        children: [
          (0, JSX.jsx)("h2", { children: "Ảnh hiện trường" }),
          E.length
            ? (0, JSX.jsx)("div", {
                style: { display: "flex", gap: ".75rem", flexWrap: "wrap" },
                children: E.map((e) =>
                  (0, JSX.jsxs)(
                    "a",
                    {
                      href: "/api/inspections/"
                        .concat(t, "/files/")
                        .concat(e.id),
                      target: "_blank",
                      rel: "noreferrer",
                      style: { width: 150 },
                      children: [
                        (0, JSX.jsx)("img", {
                          src: "/api/inspections/"
                            .concat(t, "/files/")
                            .concat(e.id),
                          alt: e.fileName,
                          style: {
                            width: 150,
                            height: 110,
                            objectFit: "cover",
                            borderRadius: 6,
                            border: "1px solid var(--border)",
                          },
                        }),
                        (0, JSX.jsx)("div", {
                          className: "sub",
                          style: { fontSize: ".8rem", wordBreak: "break-all" },
                          children: e.fileName,
                        }),
                      ],
                    },
                    e.id,
                  ),
                ),
              })
            : (0, JSX.jsx)("p", { className: "sub", children: "Chưa có ảnh." }),
          U &&
            (0, JSX.jsxs)("div", {
              style: { marginTop: ".75rem" },
              children: [
                (0, JSX.jsx)("label", {
                  htmlFor: "ph",
                  children: "Chụp hoặc chọn ảnh",
                }),
                (0, JSX.jsx)("input", {
                  id: "ph",
                  ref: H,
                  type: "file",
                  accept: "image/jpeg,image/png,image/webp",
                  capture: "environment",
                  onChange: () => P(H, "ANH"),
                  disabled: _,
                }),
              ],
            }),
        ],
      }),
      (0, JSX.jsxs)("div", {
        className: "card",
        style: { marginTop: "1rem" },
        children: [
          (0, JSX.jsx)("h2", { children: "Biên bản kiểm tra" }),
          F.length
            ? (0, JSX.jsx)("ul", {
                style: { paddingLeft: "1.1rem" },
                children: F.map((e) =>
                  (0, JSX.jsxs)(
                    "li",
                    {
                      children: [
                        (0, JSX.jsx)("a", {
                          href: "/api/inspections/"
                            .concat(t, "/files/")
                            .concat(e.id),
                          target: "_blank",
                          rel: "noreferrer",
                          children: e.fileName,
                        }),
                        " ",
                        (0, JSX.jsxs)("span", {
                          className: "sub",
                          children: ["(", (0, formatTime)(e.uploadedAt), ")"],
                        }),
                      ],
                    },
                    e.id,
                  ),
                ),
              })
            : (0, JSX.jsx)("p", {
                className: "sub",
                children: "Chưa có biên bản.",
              }),
          U &&
            (0, JSX.jsxs)("div", {
              children: [
                (0, JSX.jsx)("label", {
                  htmlFor: "bb",
                  children: "Tải biên bản (PDF hoặc ảnh chụp)",
                }),
                (0, JSX.jsx)("input", {
                  id: "bb",
                  ref: k,
                  type: "file",
                  accept: "application/pdf,image/jpeg,image/png,image/webp",
                  onChange: () => P(k, "BIEN_BAN"),
                  disabled: _,
                }),
              ],
            }),
        ],
      }),
      g &&
        (0, JSX.jsx)(Modal, {
          title: "Báo kết quả khắc phục",
          onClose: () => j(null),
          children: (0, JSX.jsxs)("form", {
            onSubmit: S,
            children: [
              (0, JSX.jsx)("p", { className: "sub", children: g.description }),
              (0, JSX.jsx)("label", {
                htmlFor: "rr",
                children: "Kết quả khắc phục",
              }),
              (0, JSX.jsx)("textarea", {
                id: "rr",
                rows: 4,
                value: b,
                onChange: (e) => f(e.target.value),
                required: !0,
              }),
              (0, JSX.jsxs)("div", {
                className: "foot",
                children: [
                  (0, JSX.jsx)("button", {
                    type: "button",
                    onClick: () => j(null),
                    children: "Hủy",
                  }),
                  (0, JSX.jsx)("button", {
                    className: "primary",
                    children: "Gửi báo cáo khắc phục",
                  }),
                ],
              }),
            ],
          }),
        }),
      v &&
        (0, JSX.jsx)(Modal, {
          title: "Thêm tồn tại",
          onClose: () => y(!1),
          children: (0, JSX.jsxs)("form", {
            onSubmit: async (e) => {
              (e.preventDefault(),
                await D(
                  () =>
                    (0, request)("/inspections/".concat(t, "/findings"), {
                      method: "POST",
                      body: { ...N, dueDate: N.dueDate || void 0 },
                    }),
                  "Đã thêm tồn tại",
                ),
                y(!1),
                C({ description: "", requirement: "", dueDate: "" }));
            },
            children: [
              (0, JSX.jsx)("label", {
                htmlFor: "nd",
                children: "Mô tả tồn tại",
              }),
              (0, JSX.jsx)("input", {
                id: "nd",
                value: N.description,
                onChange: (e) => C({ ...N, description: e.target.value }),
                required: !0,
              }),
              (0, JSX.jsx)("label", {
                htmlFor: "nr",
                children: "Yêu cầu khắc phục",
              }),
              (0, JSX.jsx)("input", {
                id: "nr",
                value: N.requirement,
                onChange: (e) => C({ ...N, requirement: e.target.value }),
              }),
              (0, JSX.jsx)("label", {
                htmlFor: "nt",
                children: "Thời hạn khắc phục",
              }),
              (0, JSX.jsx)("input", {
                id: "nt",
                type: "date",
                value: N.dueDate,
                onChange: (e) => C({ ...N, dueDate: e.target.value }),
              }),
              (0, JSX.jsxs)("div", {
                className: "foot",
                children: [
                  (0, JSX.jsx)("button", {
                    type: "button",
                    onClick: () => y(!1),
                    children: "Hủy",
                  }),
                  (0, JSX.jsx)("button", {
                    className: "primary",
                    children: "Thêm",
                  }),
                ],
              }),
            ],
          }),
        }),
    ],
  });
}
export { u as default };
