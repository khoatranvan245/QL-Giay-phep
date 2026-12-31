"use client";
// Phục dựng từ mô-đun 6526 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import Link from "next/link";
import * as Navigation from "next/navigation";
import { useCurrentUser, hasPermission } from "./shared/session.js";
import { request, upload, formatTime } from "./shared/api.js";
import {
  issuerType,
  permitStatus,
  formatDate,
  formatKm,
  events,
  requestStatus,
  inspectionStatus,
} from "./shared/labels.js";
import { Badge, Message, Modal } from "./shared/ui.js";
function u() {
  let e = (0, useCurrentUser)(),
    { id: n } = (0, Navigation.useParams)(),
    [t, a] = (0, React.useState)(null),
    [u, p] = (0, React.useState)(""),
    [m, x] = (0, React.useState)(""),
    [j, g] = (0, React.useState)(!1),
    [v, N] = (0, React.useState)({
      eventType: "GIA_HAN",
      docNo: "",
      docDate: "",
      newEndDate: "",
      note: "",
    }),
    [b, y] = (0, React.useState)(!1),
    [f, C] = (0, React.useState)(""),
    [H, A] = (0, React.useState)(!1),
    [w, T] = (0, React.useState)({
      requestType: "GIA_HAN",
      newEndDate: "",
      docNo: "",
      docDate: "",
      note: "",
    }),
    [_, D] = (0, React.useState)(null),
    [k, S] = (0, React.useState)({ docNo: "", note: "" }),
    [E, P] = (0, React.useState)(null),
    [q, U] = (0, React.useState)(""),
    [F, G] = (0, React.useState)({ pct: "", note: "" }),
    [O, L] = (0, React.useState)(!1),
    I = (0, React.useRef)(null),
    [M, R] = (0, React.useState)("GIAY_PHEP"),
    [B, K] = (0, React.useState)(!1),
    X = (0, React.useCallback)(
      () =>
        (0, request)("/permits/".concat(n))
          .then((e) => {
            var n, t;
            (a(e),
              G({
                pct: null != (n = e.progressPercent) ? n : "",
                note: null != (t = e.progressNote) ? t : "",
              }));
          })
          .catch((e) => p(e.message)),
      [n],
    );
  if (
    ((0, React.useEffect)(() => {
      X();
    }, [X]),
    !t)
  )
    return u
      ? (0, JSX.jsx)("div", { className: "alert error", children: u })
      : (0, JSX.jsx)("p", { className: "sub", children: "Đang tải…" });
  let $ = !e.isOfficeScoped || e.officeIds.includes(t.officeId),
    Y = (0, hasPermission)(e, "permit.write") && $,
    Q = !!t.voidedAt,
    V = ["DA_THU_HOI", "DA_CHAM_DUT", "DA_HOAN_THANH", "DA_HUY"].includes(
      t.status,
    ),
    W = async (e, n) => {
      (p(""), x(""));
      try {
        (await e(), x(n), await X());
      } catch (e) {
        p(e.message);
      }
    };
  async function z(e) {
    (e.preventDefault(), p(""));
    try {
      (await (0, request)("/permits/".concat(n, "/events"), {
        method: "POST",
        body: {
          version: t.version,
          ...v,
          docDate: v.docDate || void 0,
          newEndDate: "GIA_HAN" === v.eventType ? v.newEndDate : void 0,
        },
      }),
        g(!1),
        x("Đã ghi nhận biến động"),
        N({
          eventType: "GIA_HAN",
          docNo: "",
          docDate: "",
          newEndDate: "",
          note: "",
        }),
        X());
    } catch (e) {
      p(e.message);
    }
  }
  async function J() {
    var e, t;
    let s = null == (t = I.current) || null == (e = t.files) ? void 0 : e[0];
    if (s) {
      (K(!0), p(""), x(""));
      try {
        (await (0, upload)("/permits/".concat(n, "/files"), s, { kind: M }),
          x("Đã tải tệp lên"),
          await X());
      } catch (e) {
        p(e.message);
      }
      (K(!1), I.current && (I.current.value = ""));
    }
  }
  let Z = (e, n) =>
    (0, JSX.jsxs)("tr", {
      children: [
        (0, JSX.jsx)("th", { style: { width: "38%" }, children: e }),
        (0, JSX.jsx)("td", { children: n || "–" }),
      ],
    });
  return (0, JSX.jsxs)(JSX.Fragment, {
    children: [
      (0, JSX.jsxs)("div", {
        className: "page-head",
        children: [
          (0, JSX.jsxs)("div", {
            children: [
              (0, JSX.jsxs)("h1", { children: ["Giấy phép ", t.permitNo] }),
              (0, JSX.jsxs)("p", {
                className: "sub",
                children: [
                  t.code,
                  " · ",
                  issuerType[t.issuerType],
                  " · ",
                  (0, JSX.jsx)(Badge, { map: permitStatus, k: t.status }),
                  t.isExtended &&
                    (0, JSX.jsxs)(JSX.Fragment, {
                      children: [
                        " ",
                        (0, JSX.jsx)("span", {
                          className: "badge",
                          children: "Đã gia hạn",
                        }),
                      ],
                    }),
                  !t.confirmedAt &&
                    (0, JSX.jsxs)(JSX.Fragment, {
                      children: [
                        " ",
                        (0, JSX.jsx)("span", {
                          className: "badge warn",
                          children: "Chờ Phòng xác nhận",
                        }),
                      ],
                    }),
                ],
              }),
            ],
          }),
          (0, JSX.jsxs)("div", {
            style: { display: "flex", gap: ".5rem", flexWrap: "wrap" },
            children: [
              Y &&
                !Q &&
                (0, JSX.jsx)(Link, {
                  href: "/permits/".concat(n, "/edit"),
                  children: (0, JSX.jsx)("button", { children: "Sửa" }),
                }),
              (0, hasPermission)(e, "permit.confirm") &&
                !t.confirmedAt &&
                !V &&
                (0, JSX.jsx)("button", {
                  className: "primary",
                  onClick: () =>
                    W(
                      () =>
                        (0, request)("/permits/".concat(n, "/confirm"), {
                          method: "POST",
                          body: { version: t.version },
                        }),
                      "Đã xác nhận giấy phép",
                    ),
                  children: "Xác nhận giấy phép",
                }),
              (0, hasPermission)(e, "permit.confirm") &&
                t.confirmedAt &&
                !Q &&
                (0, JSX.jsx)("button", {
                  onClick: () => g(!0),
                  children: "Ghi nhận biến động",
                }),
              Y &&
                t.confirmedAt &&
                !V &&
                !(0, hasPermission)(e, "permit.confirm") &&
                (0, JSX.jsx)("button", {
                  onClick: () => A(!0),
                  children: "Đề xuất gia hạn, tạm dừng, thu hồi…",
                }),
              (0, hasPermission)(e, "permit.confirm") &&
                !Q &&
                0 === t.inspections.length &&
                (0, JSX.jsx)("button", {
                  className: "danger",
                  onClick: () => y(!0),
                  children: "Hủy (nhập nhầm)",
                }),
              (0, hasPermission)(e, "inspection.write") &&
                $ &&
                !Q &&
                (0, JSX.jsx)(Link, {
                  href: "/inspections/new?permitId=".concat(n),
                  children: (0, JSX.jsx)("button", {
                    children: "Lập kiểm tra hiện trường",
                  }),
                }),
            ],
          }),
        ],
      }),
      (0, JSX.jsx)(Message, { error: u, ok: m }),
      Q &&
        (0, JSX.jsxs)("div", {
          className: "alert error",
          children: [
            "Giấy phép này đã bị ",
            (0, JSX.jsx)("strong", { children: "hủy do nhập nhầm" }),
            ": ",
            t.voidReason,
            ". Bản ghi được giữ lại để đối chiếu, không tính vào thống kê và số giấy phép đã được giải phóng.",
          ],
        }),
      ["SAP_HET_HAN", "DA_HET_HAN"].includes(t.status) &&
        (0, JSX.jsxs)("div", {
          className: "alert ".concat(
            "DA_HET_HAN" === t.status ? "error" : "info",
          ),
          children: [
            "DA_HET_HAN" === t.status
              ? "Đã quá hạn ".concat(Math.abs(t.daysLeft), " ngày")
              : "Còn ".concat(t.daysLeft, " ngày đến hạn"),
            ". Cảnh báo chỉ để theo dõi, không làm thay đổi hiệu lực giấy phép.",
          ],
        }),
      (0, JSX.jsxs)("div", {
        className: "grid2",
        style: { alignItems: "start" },
        children: [
          (0, JSX.jsxs)("div", {
            className: "card table-wrap",
            children: [
              (0, JSX.jsx)("h2", { children: "Thông tin giấy phép" }),
              (0, JSX.jsx)("table", {
                children: (0, JSX.jsxs)("tbody", {
                  children: [
                    Z("Cơ quan cấp", t.authorityName),
                    Z("Ngày cấp", (0, formatDate)(t.issueDate)),
                    Z("Tổ chức, cá nhân được cấp phép", t.organizationName),
                    Z("Công trình, hạng mục", t.workName),
                    Z("Nội dung thi công", t.content),
                    Z(
                      "Tuyến đường",
                      "".concat(t.routeCode, " – ").concat(t.routeName),
                    ),
                    Z(
                      "Lý trình",
                      ""
                        .concat((0, formatKm)(t.kmStartM), " – ")
                        .concat((0, formatKm)(t.kmEndM)),
                    ),
                    Z("Địa bàn hành chính", t.jurisdictionName),
                    Z("Văn phòng phụ trách", t.officeName),
                    Z("Thi công từ ngày", (0, formatDate)(t.startDate)),
                    Z("Hết hạn theo giấy phép", (0, formatDate)(t.endDate)),
                    t.isExtended &&
                      Z(
                        "Hết hạn sau gia hạn",
                        (0, formatDate)(t.effectiveEndDate),
                      ),
                    Z(
                      "Điều kiện, yêu cầu",
                      (0, JSX.jsx)("span", {
                        style: { whiteSpace: "pre-wrap" },
                        children: t.conditions,
                      }),
                    ),
                  ],
                }),
              }),
            ],
          }),
          (0, JSX.jsxs)("div", {
            children: [
              (0, JSX.jsxs)("div", {
                className: "card",
                style: { marginBottom: "1rem" },
                children: [
                  (0, JSX.jsx)("h2", { children: "Tiến độ thi công" }),
                  (0, JSX.jsxs)("p", {
                    children: [
                      null != t.progressPercent
                        ? "".concat(t.progressPercent, "%")
                        : "Chưa cập nhật",
                      t.progressUpdatedAt &&
                        (0, JSX.jsxs)("span", {
                          className: "sub",
                          children: [
                            " · cập nhật ",
                            (0, formatTime)(t.progressUpdatedAt),
                          ],
                        }),
                    ],
                  }),
                  t.progressNote &&
                    (0, JSX.jsx)("p", {
                      style: { whiteSpace: "pre-wrap" },
                      children: t.progressNote,
                    }),
                  Y &&
                    !Q &&
                    (0, JSX.jsxs)("form", {
                      onSubmit: (e) => {
                        (e.preventDefault(),
                          W(
                            () =>
                              (0, request)("/permits/".concat(n), {
                                method: "PATCH",
                                body: {
                                  progressPercent:
                                    "" === F.pct ? null : Number(F.pct),
                                  progressNote: F.note,
                                  version: t.version,
                                },
                              }),
                            "Đã cập nhật tiến độ",
                          ));
                      },
                      children: [
                        (0, JSX.jsx)("div", {
                          className: "grid2",
                          children: (0, JSX.jsxs)("div", {
                            children: [
                              (0, JSX.jsx)("label", {
                                htmlFor: "pp",
                                children: "Hoàn thành (%)",
                              }),
                              (0, JSX.jsx)("input", {
                                id: "pp",
                                type: "number",
                                min: 0,
                                max: 100,
                                value: F.pct,
                                onChange: (e) =>
                                  G({ ...F, pct: e.target.value }),
                              }),
                            ],
                          }),
                        }),
                        (0, JSX.jsx)("label", {
                          htmlFor: "pnn",
                          children: "Ghi chú tiến độ",
                        }),
                        (0, JSX.jsx)("textarea", {
                          id: "pnn",
                          rows: 2,
                          value: F.note,
                          onChange: (e) => G({ ...F, note: e.target.value }),
                        }),
                        (0, JSX.jsx)("div", {
                          style: { marginTop: ".5rem" },
                          children: (0, JSX.jsx)("button", {
                            children: "Cập nhật tiến độ",
                          }),
                        }),
                      ],
                    }),
                ],
              }),
              (0, JSX.jsxs)("div", {
                className: "card",
                children: [
                  (0, JSX.jsx)("h2", { children: "Tệp giấy phép và tài liệu" }),
                  t.files.length
                    ? (0, JSX.jsx)("ul", {
                        style: { paddingLeft: "1.1rem" },
                        children: t.files.map((e) =>
                          (0, JSX.jsxs)(
                            "li",
                            {
                              children: [
                                (0, JSX.jsx)("a", {
                                  href: "/api/permits/"
                                    .concat(n, "/files/")
                                    .concat(e.id),
                                  target: "_blank",
                                  rel: "noreferrer",
                                  children: e.fileName,
                                }),
                                " ",
                                (0, JSX.jsxs)("span", {
                                  className: "sub",
                                  children: [
                                    "(",
                                    "GIAY_PHEP" === e.kind
                                      ? "Giấy phép"
                                      : "Tài liệu liên quan",
                                    ", ",
                                    (0, formatTime)(e.uploadedAt),
                                    ")",
                                  ],
                                }),
                              ],
                            },
                            e.id,
                          ),
                        ),
                      })
                    : (0, JSX.jsx)("p", {
                        className: "sub",
                        children: "Chưa có tệp.",
                      }),
                  Y &&
                    (0, JSX.jsxs)("div", {
                      className: "toolbar",
                      style: { marginTop: ".5rem" },
                      children: [
                        (0, JSX.jsxs)("select", {
                          "aria-label": "Loại tệp",
                          value: M,
                          onChange: (e) => R(e.target.value),
                          children: [
                            (0, JSX.jsx)("option", {
                              value: "GIAY_PHEP",
                              children: "Bản giấy phép",
                            }),
                            (0, JSX.jsx)("option", {
                              value: "LIEN_QUAN",
                              children: "Tài liệu liên quan",
                            }),
                          ],
                        }),
                        (0, JSX.jsx)("input", {
                          ref: I,
                          type: "file",
                          accept:
                            "application/pdf,image/jpeg,image/png,image/webp",
                          "aria-label": "Chọn tệp",
                          onChange: J,
                          disabled: B,
                        }),
                      ],
                    }),
                  Y &&
                    (0, JSX.jsx)("div", {
                      className: "field-hint",
                      children: "PDF hoặc ảnh JPG/PNG/WEBP, tối đa 20 MB.",
                    }),
                ],
              }),
            ],
          }),
        ],
      }),
      (0, JSX.jsxs)("div", {
        className: "card table-wrap",
        style: { marginTop: "1rem" },
        children: [
          (0, JSX.jsx)("h2", {
            children: "Biến động: gia hạn, điều chỉnh, tạm dừng, thu hồi",
          }),
          t.events.length
            ? (0, JSX.jsxs)("table", {
                children: [
                  (0, JSX.jsx)("thead", {
                    children: (0, JSX.jsxs)("tr", {
                      children: [
                        (0, JSX.jsx)("th", { children: "Thời điểm" }),
                        (0, JSX.jsx)("th", { children: "Loại" }),
                        (0, JSX.jsx)("th", { children: "Số văn bản" }),
                        (0, JSX.jsx)("th", { children: "Hạn mới" }),
                        (0, JSX.jsx)("th", { children: "Ghi chú" }),
                        (0, JSX.jsx)("th", { children: "Người ghi nhận" }),
                      ],
                    }),
                  }),
                  (0, JSX.jsx)("tbody", {
                    children: t.events.map((e) =>
                      (0, JSX.jsxs)(
                        "tr",
                        {
                          children: [
                            (0, JSX.jsx)("td", {
                              children: (0, formatTime)(e.createdAt),
                            }),
                            (0, JSX.jsx)("td", {
                              children: events[e.eventType],
                            }),
                            (0, JSX.jsxs)("td", {
                              children: [
                                e.docNo,
                                e.docDate &&
                                  " (".concat((0, formatDate)(e.docDate), ")"),
                              ],
                            }),
                            (0, JSX.jsx)("td", {
                              children: (0, formatDate)(e.newEndDate),
                            }),
                            (0, JSX.jsx)("td", { children: e.note }),
                            (0, JSX.jsx)("td", { children: e.createdByName }),
                          ],
                        },
                        e.id,
                      ),
                    ),
                  }),
                ],
              })
            : (0, JSX.jsx)("p", {
                className: "sub",
                children: "Chưa có biến động.",
              }),
        ],
      }),
      (t.requests.length > 0 ||
        (Y && !V && !(0, hasPermission)(e, "permit.confirm"))) &&
        (0, JSX.jsxs)("div", {
          className: "card table-wrap",
          style: { marginTop: "1rem" },
          children: [
            (0, JSX.jsx)("h2", {
              children: "Đề xuất của Văn phòng gửi Phòng QL,TCGT",
            }),
            t.requests.length
              ? (0, JSX.jsxs)("table", {
                  children: [
                    (0, JSX.jsx)("thead", {
                      children: (0, JSX.jsxs)("tr", {
                        children: [
                          (0, JSX.jsx)("th", { children: "Ngày gửi" }),
                          (0, JSX.jsx)("th", { children: "Đề xuất" }),
                          (0, JSX.jsx)("th", { children: "Nội dung / lý do" }),
                          (0, JSX.jsx)("th", { children: "Tình trạng" }),
                          (0, JSX.jsx)("th", {}),
                        ],
                      }),
                    }),
                    (0, JSX.jsx)("tbody", {
                      children: t.requests.map((n) =>
                        (0, JSX.jsxs)(
                          "tr",
                          {
                            children: [
                              (0, JSX.jsxs)("td", {
                                children: [
                                  (0, formatTime)(n.createdAt),
                                  (0, JSX.jsx)("div", {
                                    className: "sub",
                                    children: n.createdByName,
                                  }),
                                ],
                              }),
                              (0, JSX.jsxs)("td", {
                                children: [
                                  events[n.requestType],
                                  n.newEndDate &&
                                    (0, JSX.jsxs)("div", {
                                      className: "sub",
                                      children: [
                                        "đến ",
                                        (0, formatDate)(n.newEndDate),
                                      ],
                                    }),
                                  n.docNo &&
                                    (0, JSX.jsxs)("div", {
                                      className: "sub",
                                      children: ["VB: ", n.docNo],
                                    }),
                                ],
                              }),
                              (0, JSX.jsx)("td", { children: n.note }),
                              (0, JSX.jsxs)("td", {
                                children: [
                                  (0, JSX.jsx)(Badge, {
                                    map: requestStatus,
                                    k: n.status,
                                  }),
                                  n.response &&
                                    (0, JSX.jsx)("div", {
                                      className: "sub",
                                      children: n.response,
                                    }),
                                  n.handledByName &&
                                    (0, JSX.jsx)("div", {
                                      className: "sub",
                                      children: n.handledByName,
                                    }),
                                ],
                              }),
                              (0, JSX.jsx)("td", {
                                style: { whiteSpace: "nowrap" },
                                children:
                                  (0, hasPermission)(e, "permit.confirm") &&
                                  "CHO_XU_LY" === n.status &&
                                  (0, JSX.jsxs)(JSX.Fragment, {
                                    children: [
                                      (0, JSX.jsx)("button", {
                                        className: "primary",
                                        onClick: () => {
                                          var e;
                                          (D(n),
                                            S({
                                              docNo:
                                                null != (e = n.docNo) ? e : "",
                                              note: "",
                                            }));
                                        },
                                        children: "Duyệt",
                                      }),
                                      " ",
                                      (0, JSX.jsx)("button", {
                                        className: "danger",
                                        onClick: () => {
                                          (P(n), U(""));
                                        },
                                        children: "Từ chối",
                                      }),
                                    ],
                                  }),
                              }),
                            ],
                          },
                          n.id,
                        ),
                      ),
                    }),
                  ],
                })
              : (0, JSX.jsx)("p", {
                  className: "sub",
                  children: "Chưa có đề xuất.",
                }),
          ],
        }),
      (0, JSX.jsxs)("div", {
        className: "card table-wrap",
        style: { marginTop: "1rem" },
        children: [
          (0, JSX.jsx)("h2", { children: "Lịch sử kiểm tra hiện trường" }),
          t.inspections.length
            ? (0, JSX.jsxs)("table", {
                children: [
                  (0, JSX.jsx)("thead", {
                    children: (0, JSX.jsxs)("tr", {
                      children: [
                        (0, JSX.jsx)("th", { children: "Mã" }),
                        (0, JSX.jsx)("th", { children: "Ngày" }),
                        (0, JSX.jsx)("th", { children: "Người kiểm tra" }),
                        (0, JSX.jsx)("th", { children: "Trạng thái" }),
                      ],
                    }),
                  }),
                  (0, JSX.jsx)("tbody", {
                    children: t.inspections.map((e) =>
                      (0, JSX.jsxs)(
                        "tr",
                        {
                          children: [
                            (0, JSX.jsx)("td", {
                              children: (0, JSX.jsx)(Link, {
                                href: "/inspections/".concat(e.id),
                                children: e.code,
                              }),
                            }),
                            (0, JSX.jsx)("td", {
                              children: (0, formatDate)(e.inspectDate),
                            }),
                            (0, JSX.jsx)("td", { children: e.inspectors }),
                            (0, JSX.jsx)("td", {
                              children: (0, JSX.jsx)(Badge, {
                                map: inspectionStatus,
                                k: e.status,
                              }),
                            }),
                          ],
                        },
                        e.id,
                      ),
                    ),
                  }),
                ],
              })
            : (0, JSX.jsx)("p", {
                className: "sub",
                children: "Chưa có đợt kiểm tra.",
              }),
        ],
      }),
      (0, JSX.jsxs)("div", {
        className: "card table-wrap",
        style: { marginTop: "1rem" },
        children: [
          (0, JSX.jsx)("h2", { children: "Lịch sử chỉnh sửa dữ liệu" }),
          (0, JSX.jsx)("button", {
            onClick: () => L(!O),
            children: O
              ? "Ẩn lịch sử"
              : "Xem lịch sử (".concat(t.history.length, ")"),
          }),
          O &&
            (0, JSX.jsxs)("table", {
              style: { marginTop: ".75rem" },
              children: [
                (0, JSX.jsx)("thead", {
                  children: (0, JSX.jsxs)("tr", {
                    children: [
                      (0, JSX.jsx)("th", { children: "Thời điểm" }),
                      (0, JSX.jsx)("th", { children: "Người thực hiện" }),
                      (0, JSX.jsx)("th", { children: "Hành động" }),
                      (0, JSX.jsx)("th", { children: "Nội dung thay đổi" }),
                    ],
                  }),
                }),
                (0, JSX.jsx)("tbody", {
                  children: t.history.map((e) =>
                    (0, JSX.jsxs)(
                      "tr",
                      {
                        children: [
                          (0, JSX.jsx)("td", {
                            children: (0, formatTime)(e.at),
                          }),
                          (0, JSX.jsx)("td", { children: e.username }),
                          (0, JSX.jsx)("td", { children: e.action }),
                          (0, JSX.jsx)("td", {
                            children: (0, JSX.jsxs)("code", {
                              style: {
                                whiteSpace: "pre-wrap",
                                fontSize: ".85rem",
                              },
                              children: [
                                e.before
                                  ? "Trước: ".concat(
                                      JSON.stringify(e.before),
                                      "\n",
                                    )
                                  : "",
                                e.after
                                  ? "Sau: ".concat(JSON.stringify(e.after))
                                  : "",
                              ],
                            }),
                          }),
                        ],
                      },
                      e.id,
                    ),
                  ),
                }),
              ],
            }),
        ],
      }),
      b &&
        (0, JSX.jsx)(Modal, {
          title: "Hủy giấy phép nhập nhầm",
          onClose: () => y(!1),
          children: (0, JSX.jsxs)("form", {
            onSubmit: (e) => {
              (e.preventDefault(),
                W(
                  () =>
                    (0, request)("/permits/".concat(n, "/void"), {
                      method: "POST",
                      body: { version: t.version, reason: f },
                    }),
                  "Đã hủy giấy phép nhập nhầm",
                ).then(() => y(!1)));
            },
            children: [
              (0, JSX.jsx)("p", {
                className: "sub",
                children:
                  "Bản ghi được giữ lại (không xóa), loại khỏi danh sách và thống kê, số giấy phép được giải phóng để nhập lại. Chỉ hủy được giấy phép chưa có đợt kiểm tra; nếu giấy phép có thật nhưng không còn hiệu lực, hãy dùng Thu hồi hoặc Chấm dứt.",
              }),
              (0, JSX.jsx)("label", { htmlFor: "vr", children: "Lý do hủy" }),
              (0, JSX.jsx)("textarea", {
                id: "vr",
                rows: 3,
                value: f,
                onChange: (e) => C(e.target.value),
                required: !0,
              }),
              (0, JSX.jsxs)("div", {
                className: "foot",
                children: [
                  (0, JSX.jsx)("button", {
                    type: "button",
                    onClick: () => y(!1),
                    children: "Không hủy",
                  }),
                  (0, JSX.jsx)("button", {
                    className: "danger",
                    children: "Xác nhận hủy",
                  }),
                ],
              }),
            ],
          }),
        }),
      H &&
        (0, JSX.jsx)(Modal, {
          title: "Đề xuất gửi Phòng QL,TCGT",
          onClose: () => A(!1),
          children: (0, JSX.jsxs)("form", {
            onSubmit: (e) => {
              (e.preventDefault(),
                W(
                  () =>
                    (0, request)("/permits/".concat(n, "/requests"), {
                      method: "POST",
                      body: {
                        version: t.version,
                        ...w,
                        newEndDate:
                          "GIA_HAN" === w.requestType ? w.newEndDate : void 0,
                        docDate: w.docDate || void 0,
                      },
                    }),
                  "Đã gửi đề xuất cho Phòng QL,TCGT",
                ).then(() => A(!1)));
            },
            children: [
              (0, JSX.jsx)("label", {
                htmlFor: "rq",
                children: "Loại đề xuất",
              }),
              (0, JSX.jsx)("select", {
                id: "rq",
                value: w.requestType,
                onChange: (e) => T({ ...w, requestType: e.target.value }),
                children: Object.entries(events).map((e) => {
                  let [n, t] = e;
                  return (0, JSX.jsx)("option", { value: n, children: t }, n);
                }),
              }),
              "GIA_HAN" === w.requestType &&
                (0, JSX.jsxs)(JSX.Fragment, {
                  children: [
                    (0, JSX.jsx)("label", {
                      htmlFor: "rn",
                      children: "Đề nghị gia hạn đến ngày",
                    }),
                    (0, JSX.jsx)("input", {
                      id: "rn",
                      type: "date",
                      value: w.newEndDate,
                      onChange: (e) => T({ ...w, newEndDate: e.target.value }),
                      required: !0,
                    }),
                    (0, JSX.jsxs)("div", {
                      className: "field-hint",
                      children: [
                        "Hiện hết hạn: ",
                        (0, formatDate)(t.effectiveEndDate),
                      ],
                    }),
                  ],
                }),
              (0, JSX.jsxs)("div", {
                className: "grid2",
                children: [
                  (0, JSX.jsxs)("div", {
                    children: [
                      (0, JSX.jsx)("label", {
                        htmlFor: "rd",
                        children: "Số văn bản đề nghị",
                      }),
                      (0, JSX.jsx)("input", {
                        id: "rd",
                        value: w.docNo,
                        onChange: (e) => T({ ...w, docNo: e.target.value }),
                      }),
                    ],
                  }),
                  (0, JSX.jsxs)("div", {
                    children: [
                      (0, JSX.jsx)("label", {
                        htmlFor: "re",
                        children: "Ngày văn bản",
                      }),
                      (0, JSX.jsx)("input", {
                        id: "re",
                        type: "date",
                        value: w.docDate,
                        onChange: (e) => T({ ...w, docDate: e.target.value }),
                      }),
                    ],
                  }),
                ],
              }),
              (0, JSX.jsx)("label", {
                htmlFor: "ro",
                children: "Lý do, nội dung đề xuất",
              }),
              (0, JSX.jsx)("textarea", {
                id: "ro",
                rows: 3,
                value: w.note,
                onChange: (e) => T({ ...w, note: e.target.value }),
                required: !0,
              }),
              (0, JSX.jsxs)("div", {
                className: "foot",
                children: [
                  (0, JSX.jsx)("button", {
                    type: "button",
                    onClick: () => A(!1),
                    children: "Hủy",
                  }),
                  (0, JSX.jsx)("button", {
                    className: "primary",
                    children: "Gửi đề xuất",
                  }),
                ],
              }),
            ],
          }),
        }),
      _ &&
        (0, JSX.jsx)(Modal, {
          title: "Duyệt đề xuất: ".concat(events[_.requestType]),
          onClose: () => D(null),
          children: (0, JSX.jsxs)("form", {
            onSubmit: (e) => {
              (e.preventDefault(),
                W(
                  () =>
                    (0, request)(
                      "/permits/requests/".concat(_.id, "/approve"),
                      {
                        method: "POST",
                        body: {
                          version: t.version,
                          docNo: k.docNo || void 0,
                          note: k.note || void 0,
                        },
                      },
                    ),
                  "Đã duyệt đề xuất và ghi nhận biến động",
                ).then(() => D(null)));
            },
            children: [
              (0, JSX.jsxs)("p", {
                className: "sub",
                children: [
                  _.note,
                  _.newEndDate &&
                    " — đề nghị gia hạn đến ".concat(
                      (0, formatDate)(_.newEndDate),
                    ),
                ],
              }),
              (0, JSX.jsx)("label", {
                htmlFor: "ad",
                children: "Số văn bản của Khu (gia hạn bắt buộc có)",
              }),
              (0, JSX.jsx)("input", {
                id: "ad",
                value: k.docNo,
                onChange: (e) => S({ ...k, docNo: e.target.value }),
                required: "GIA_HAN" === _.requestType,
              }),
              (0, JSX.jsx)("label", {
                htmlFor: "an",
                children: "Ghi chú thêm (không bắt buộc)",
              }),
              (0, JSX.jsx)("textarea", {
                id: "an",
                rows: 2,
                value: k.note,
                onChange: (e) => S({ ...k, note: e.target.value }),
              }),
              (0, JSX.jsxs)("div", {
                className: "foot",
                children: [
                  (0, JSX.jsx)("button", {
                    type: "button",
                    onClick: () => D(null),
                    children: "Hủy",
                  }),
                  (0, JSX.jsx)("button", {
                    className: "primary",
                    children: "Duyệt và ghi nhận",
                  }),
                ],
              }),
            ],
          }),
        }),
      E &&
        (0, JSX.jsx)(Modal, {
          title: "Từ chối đề xuất",
          onClose: () => P(null),
          children: (0, JSX.jsxs)("form", {
            onSubmit: (e) => {
              (e.preventDefault(),
                W(
                  () =>
                    (0, request)("/permits/requests/".concat(E.id, "/reject"), {
                      method: "POST",
                      body: { version: t.version, response: q },
                    }),
                  "Đã từ chối đề xuất",
                ).then(() => P(null)));
            },
            children: [
              (0, JSX.jsx)("label", {
                htmlFor: "rj",
                children: "Lý do từ chối (Văn phòng sẽ thấy)",
              }),
              (0, JSX.jsx)("textarea", {
                id: "rj",
                rows: 3,
                value: q,
                onChange: (e) => U(e.target.value),
                required: !0,
              }),
              (0, JSX.jsxs)("div", {
                className: "foot",
                children: [
                  (0, JSX.jsx)("button", {
                    type: "button",
                    onClick: () => P(null),
                    children: "Hủy",
                  }),
                  (0, JSX.jsx)("button", {
                    className: "danger",
                    children: "Từ chối",
                  }),
                ],
              }),
            ],
          }),
        }),
      j &&
        (0, JSX.jsx)(Modal, {
          title: "Ghi nhận biến động giấy phép",
          onClose: () => g(!1),
          children: (0, JSX.jsxs)("form", {
            onSubmit: z,
            children: [
              (0, JSX.jsx)(Message, { error: u }),
              (0, JSX.jsx)("label", {
                htmlFor: "et",
                children: "Loại biến động",
              }),
              (0, JSX.jsx)("select", {
                id: "et",
                value: v.eventType,
                onChange: (e) => N({ ...v, eventType: e.target.value }),
                children: Object.entries(events).map((e) => {
                  let [n, t] = e;
                  return (0, JSX.jsx)("option", { value: n, children: t }, n);
                }),
              }),
              "GIA_HAN" === v.eventType &&
                (0, JSX.jsxs)(JSX.Fragment, {
                  children: [
                    (0, JSX.jsx)("label", {
                      htmlFor: "en",
                      children: "Ngày kết thúc mới",
                    }),
                    (0, JSX.jsx)("input", {
                      id: "en",
                      type: "date",
                      value: v.newEndDate,
                      onChange: (e) => N({ ...v, newEndDate: e.target.value }),
                      required: !0,
                    }),
                    (0, JSX.jsxs)("div", {
                      className: "field-hint",
                      children: [
                        "Hiện hết hạn: ",
                        (0, formatDate)(t.effectiveEndDate),
                        ". Ngày gốc trên giấy phép được giữ nguyên.",
                      ],
                    }),
                  ],
                }),
              (0, JSX.jsxs)("div", {
                className: "grid2",
                children: [
                  (0, JSX.jsxs)("div", {
                    children: [
                      (0, JSX.jsx)("label", {
                        htmlFor: "ed",
                        children: "Số văn bản",
                      }),
                      (0, JSX.jsx)("input", {
                        id: "ed",
                        value: v.docNo,
                        onChange: (e) => N({ ...v, docNo: e.target.value }),
                      }),
                    ],
                  }),
                  (0, JSX.jsxs)("div", {
                    children: [
                      (0, JSX.jsx)("label", {
                        htmlFor: "ee",
                        children: "Ngày văn bản",
                      }),
                      (0, JSX.jsx)("input", {
                        id: "ee",
                        type: "date",
                        value: v.docDate,
                        onChange: (e) => N({ ...v, docDate: e.target.value }),
                      }),
                    ],
                  }),
                ],
              }),
              (0, JSX.jsx)("label", {
                htmlFor: "eo",
                children: "Ghi chú / lý do",
              }),
              (0, JSX.jsx)("textarea", {
                id: "eo",
                rows: 3,
                value: v.note,
                onChange: (e) => N({ ...v, note: e.target.value }),
              }),
              (0, JSX.jsxs)("div", {
                className: "foot",
                children: [
                  (0, JSX.jsx)("button", {
                    type: "button",
                    onClick: () => g(!1),
                    children: "Hủy",
                  }),
                  (0, JSX.jsx)("button", {
                    className: "primary",
                    children: "Ghi nhận",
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
