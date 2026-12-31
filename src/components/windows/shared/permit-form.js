"use client";
// Phục dựng từ mô-đun 2505 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import * as Navigation from "next/navigation";
import { useCatalogs, Message, Select } from "./ui.js";
import { formatKm, parseKm } from "./labels.js";
import { request } from "./api.js";
function c(e) {
  var t, n, c, d, h, u, p, m, g, v, x, j, y;
  let { me: f, permit: b } = e,
    C = (0, Navigation.useRouter)(),
    N = (0, useCatalogs)(),
    k = !!(null == b ? void 0 : b.confirmedAt),
    [H, A] = (0, React.useState)({
      issuerType: null != (t = null == b ? void 0 : b.issuerType) ? t : "",
      permitNo: null != (n = null == b ? void 0 : b.permitNo) ? n : "",
      issueDate: null != (c = null == b ? void 0 : b.issueDate) ? c : "",
      authorityId: null != (d = null == b ? void 0 : b.authorityId) ? d : "",
      organizationId:
        null != (h = null == b ? void 0 : b.organizationId) ? h : "",
      workName: null != (u = null == b ? void 0 : b.workName) ? u : "",
      content: null != (p = null == b ? void 0 : b.content) ? p : "",
      routeId: null != (m = null == b ? void 0 : b.routeId) ? m : "",
      kmStart: b ? (0, formatKm)(b.kmStartM) : "",
      kmEnd: b ? (0, formatKm)(b.kmEndM) : "",
      jurisdictionId:
        null != (g = null == b ? void 0 : b.jurisdictionId) ? g : "",
      officeId:
        null != (v = null == b ? void 0 : b.officeId)
          ? v
          : f.isOfficeScoped && 1 === f.officeIds.length
            ? f.officeIds[0]
            : "",
      startDate: null != (x = null == b ? void 0 : b.startDate) ? x : "",
      endDate: null != (j = null == b ? void 0 : b.endDate) ? j : "",
      conditions: null != (y = null == b ? void 0 : b.conditions) ? y : "",
    }),
    [_, I] = (0, React.useState)(""),
    [T, D] = (0, React.useState)(""),
    [w, U] = (0, React.useState)(!1),
    S = (e, t) => A((n) => ({ ...n, [e]: t })),
    E = f.isOfficeScoped
      ? N.offices.filter((e) => f.officeIds.includes(e.id))
      : N.offices;
  async function P() {
    if (_.trim())
      try {
        let e = await (0, request)("/catalogs/organizations", {
          method: "POST",
          body: { name: _.trim() },
        });
        (N.reload(), S("organizationId", e.id), I(""), D(""));
      } catch (e) {
        D(e.message);
      }
  }
  async function K(e) {
    (e.preventDefault(), D(""));
    let t = (0, parseKm)(H.kmStart),
      n = (0, parseKm)(H.kmEnd);
    if (null == t || null == n) return void D("Km nhập theo dạng Km123+500");
    if (!H.issuerType)
      return void D("Phải chọn loại giấy phép: Khu cấp hoặc cơ quan khác cấp");
    let a = {
      issuerType: H.issuerType,
      permitNo: H.permitNo,
      issueDate: H.issueDate,
      authorityId: H.authorityId,
      organizationId: H.organizationId,
      workName: H.workName,
      content: H.content,
      routeId: H.routeId,
      kmStartM: t,
      kmEndM: n,
      jurisdictionId: H.jurisdictionId || null,
      officeId: H.officeId,
      startDate: H.startDate,
      endDate: H.endDate,
      conditions: H.conditions,
      ...(b ? { version: b.version } : {}),
    };
    U(!0);
    try {
      let e = b
        ? await (0, request)("/permits/".concat(b.id), {
            method: "PATCH",
            body: a,
          })
        : await (0, request)("/permits", { method: "POST", body: a });
      C.push("/permits/".concat(e.id));
    } catch (e) {
      (D(e.message), U(!1));
    }
  }
  return (0, JSX.jsxs)("form", {
    className: "card",
    onSubmit: K,
    children: [
      (0, JSX.jsx)(Message, { error: T }),
      k &&
        (0, JSX.jsx)("div", {
          className: "alert info",
          children:
            "Giấy phép đã xác nhận: chỉ sửa được địa bàn và nội dung; thay đổi thời hạn dùng “Ghi nhận biến động”.",
        }),
      (0, JSX.jsxs)("fieldset", {
        style: { border: 0, padding: 0, margin: 0 },
        disabled: k,
        children: [
          (0, JSX.jsx)("legend", {
            style: { fontWeight: 600 },
            children: "Loại giấy phép",
          }),
          (0, JSX.jsxs)("div", {
            className: "checks",
            style: { marginTop: ".25rem" },
            children: [
              (0, JSX.jsxs)("label", {
                children: [
                  (0, JSX.jsx)("input", {
                    type: "radio",
                    name: "it",
                    checked: "KHU" === H.issuerType,
                    onChange: () => S("issuerType", "KHU"),
                  }),
                  " Do Khu QLĐB III cấp",
                ],
              }),
              (0, JSX.jsxs)("label", {
                children: [
                  (0, JSX.jsx)("input", {
                    type: "radio",
                    name: "it",
                    checked: "KHAC" === H.issuerType,
                    onChange: () => S("issuerType", "KHAC"),
                  }),
                  " Do cơ quan khác cấp",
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
                    htmlFor: "pn",
                    children: "Số giấy phép",
                  }),
                  (0, JSX.jsx)("input", {
                    id: "pn",
                    value: H.permitNo,
                    onChange: (e) => S("permitNo", e.target.value),
                    required: !0,
                  }),
                ],
              }),
              (0, JSX.jsxs)("div", {
                children: [
                  (0, JSX.jsx)("label", {
                    htmlFor: "pd",
                    children: "Ngày cấp",
                  }),
                  (0, JSX.jsx)("input", {
                    id: "pd",
                    type: "date",
                    value: H.issueDate,
                    onChange: (e) => S("issueDate", e.target.value),
                    required: !0,
                  }),
                ],
              }),
              (0, JSX.jsxs)("div", {
                children: [
                  (0, JSX.jsx)("label", {
                    htmlFor: "pa",
                    children: "Cơ quan cấp giấy phép",
                  }),
                  (0, JSX.jsx)(Select, {
                    id: "pa",
                    value: H.authorityId,
                    onChange: (e) => S("authorityId", e),
                    items: N.authorities,
                    placeholder: "Chọn cơ quan cấp",
                  }),
                ],
              }),
              (0, JSX.jsxs)("div", {
                children: [
                  (0, JSX.jsx)("label", {
                    htmlFor: "po",
                    children: "Tổ chức, cá nhân được cấp phép",
                  }),
                  (0, JSX.jsx)(Select, {
                    id: "po",
                    value: H.organizationId,
                    onChange: (e) => S("organizationId", e),
                    items: N.organizations,
                    placeholder: "Chọn đơn vị thi công",
                  }),
                  (0, JSX.jsxs)("div", {
                    style: {
                      display: "flex",
                      gap: ".5rem",
                      marginTop: ".35rem",
                    },
                    children: [
                      (0, JSX.jsx)("input", {
                        "aria-label": "Tên đơn vị mới",
                        placeholder: "Hoặc nhập tên đơn vị mới",
                        value: _,
                        onChange: (e) => I(e.target.value),
                      }),
                      (0, JSX.jsx)("button", {
                        type: "button",
                        onClick: P,
                        children: "Thêm",
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          (0, JSX.jsx)("label", {
            htmlFor: "pw",
            children: "Tên công trình, hạng mục thi công",
          }),
          (0, JSX.jsx)("input", {
            id: "pw",
            value: H.workName,
            onChange: (e) => S("workName", e.target.value),
            required: !0,
          }),
          (0, JSX.jsxs)("div", {
            className: "grid2",
            children: [
              (0, JSX.jsxs)("div", {
                children: [
                  (0, JSX.jsx)("label", {
                    htmlFor: "pr",
                    children: "Tuyến đường (QL/cao tốc)",
                  }),
                  (0, JSX.jsx)(Select, {
                    id: "pr",
                    value: H.routeId,
                    onChange: (e) => S("routeId", e),
                    items: N.routes,
                    placeholder: "Chọn tuyến",
                  }),
                ],
              }),
              (0, JSX.jsxs)("div", {
                children: [
                  (0, JSX.jsx)("label", {
                    htmlFor: "pk1",
                    children: "Km bắt đầu",
                  }),
                  (0, JSX.jsx)("input", {
                    id: "pk1",
                    placeholder: "Km123+500",
                    value: H.kmStart,
                    onChange: (e) => S("kmStart", e.target.value),
                    required: !0,
                  }),
                ],
              }),
              (0, JSX.jsxs)("div", {
                children: [
                  (0, JSX.jsx)("label", {
                    htmlFor: "pk2",
                    children: "Km kết thúc",
                  }),
                  (0, JSX.jsx)("input", {
                    id: "pk2",
                    placeholder: "Km124+200",
                    value: H.kmEnd,
                    onChange: (e) => S("kmEnd", e.target.value),
                    required: !0,
                  }),
                ],
              }),
              (0, JSX.jsxs)("div", {
                children: [
                  (0, JSX.jsx)("label", {
                    htmlFor: "ps",
                    children: "Ngày bắt đầu thi công",
                  }),
                  (0, JSX.jsx)("input", {
                    id: "ps",
                    type: "date",
                    value: H.startDate,
                    onChange: (e) => S("startDate", e.target.value),
                    required: !0,
                  }),
                ],
              }),
              (0, JSX.jsxs)("div", {
                children: [
                  (0, JSX.jsx)("label", {
                    htmlFor: "pe",
                    children: "Ngày kết thúc theo giấy phép",
                  }),
                  (0, JSX.jsx)("input", {
                    id: "pe",
                    type: "date",
                    value: H.endDate,
                    onChange: (e) => S("endDate", e.target.value),
                    required: !0,
                  }),
                ],
              }),
            ],
          }),
          (0, JSX.jsx)("label", {
            htmlFor: "pf",
            children: "Văn phòng quản lý phụ trách",
          }),
          (0, JSX.jsx)(Select, {
            id: "pf",
            value: H.officeId,
            onChange: (e) =>
              A((prev) => ({ ...prev, officeId: e, jurisdictionId: "" })),
            items: E,
            placeholder: "Chọn Văn phòng",
          }),
          (0, JSX.jsx)("label", {
            htmlFor: "pc",
            children: "Các điều kiện, yêu cầu trong giấy phép",
          }),
          (0, JSX.jsx)("textarea", {
            id: "pc",
            rows: 4,
            value: H.conditions,
            onChange: (e) => S("conditions", e.target.value),
          }),
        ],
      }),
      (0, JSX.jsx)("label", { htmlFor: "pj", children: "Địa bàn hành chính" }),
      (0, JSX.jsx)(Select, {
        id: "pj",
        value: H.jurisdictionId,
        onChange: (e) => S("jurisdictionId", e),
        items: N.jurisdictions.filter(
          (j) => !j.officeId || !H.officeId || j.officeId === H.officeId,
        ),
        placeholder: "(không bắt buộc)",
      }),
      (0, JSX.jsx)("label", { htmlFor: "pt", children: "Nội dung thi công" }),
      (0, JSX.jsx)("textarea", {
        id: "pt",
        rows: 3,
        value: H.content,
        onChange: (e) => S("content", e.target.value),
        disabled: !1,
      }),
      (0, JSX.jsxs)("div", {
        style: { marginTop: "1rem", display: "flex", gap: ".5rem" },
        children: [
          (0, JSX.jsx)("button", {
            className: "primary",
            disabled: w,
            children: b ? "Lưu thay đổi" : "Lưu giấy phép",
          }),
          (0, JSX.jsx)("button", {
            type: "button",
            onClick: () => C.back(),
            children: "Hủy",
          }),
        ],
      }),
    ],
  });
}
export { c as PermitForm };
