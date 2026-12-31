"use client";
// Phục dựng từ mô-đun 2962 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import * as Navigation from "next/navigation";
import { parseKm, formatKm } from "./shared/labels.js";
import { request } from "./shared/api.js";
import { Message } from "./shared/ui.js";
function o() {
  let e = (0, Navigation.useRouter)(),
    t = (0, Navigation.useSearchParams)(),
    [n, o] = (0, React.useState)(null),
    [h, d] = (0, React.useState)(""),
    [u, m] = (0, React.useState)([]),
    [p, g] = (0, React.useState)({
      inspectDate: new Intl.DateTimeFormat("sv-SE", {
        timeZone: "Asia/Ho_Chi_Minh",
      }).format(new Date()),
      location: "",
      kmFrom: "",
      kmTo: "",
      inspectors: "",
      content: "",
      result: "",
      actualStatus: "",
      compliance: "",
      status: "DA_KIEM_TRA",
    }),
    [x, j] = (0, React.useState)([]),
    [v, k] = (0, React.useState)(""),
    [b, C] = (0, React.useState)(!1),
    N = (e, t) => g((n) => ({ ...n, [e]: t }));
  async function f(t) {
    if ((t.preventDefault(), k(""), !n))
      return void k("Chọn giấy phép được kiểm tra");
    let a = p.kmFrom ? (0, parseKm)(p.kmFrom) : null,
      i = p.kmTo ? (0, parseKm)(p.kmTo) : null;
    if ((p.kmFrom && null == a) || (p.kmTo && null == i))
      return void k("Km nhập theo dạng Km123+500");
    C(!0);
    try {
      let t = await (0, request)("/inspections", {
        method: "POST",
        body: {
          permitId: n.id,
          inspectDate: p.inspectDate,
          location: p.location,
          kmFromM: a,
          kmToM: i,
          inspectors: p.inspectors,
          content: p.content,
          result: p.result,
          actualStatus: p.actualStatus,
          compliance: p.compliance,
          status: p.status,
          findings: x
            .filter((e) => e.description.trim())
            .map((e) => ({ ...e, dueDate: e.dueDate || void 0 })),
        },
      });
      e.push("/inspections/".concat(t.id));
    } catch (e) {
      (k(e.message), C(!1));
    }
  }
  return (
    (0, React.useEffect)(() => {
      let e = t.get("permitId");
      e &&
        (0, request)("/permits/".concat(e))
          .then(o)
          .catch((e) => k(e.message));
    }, [t]),
    (0, React.useEffect)(() => {
      if (h.trim().length < 2) return void m([]);
      let e = setTimeout(
        () =>
          (0, request)(
            "/permits?q=".concat(encodeURIComponent(h), "&pageSize=8"),
          )
            .then((e) => m(e.items))
            .catch(() => {}),
        250,
      );
      return () => clearTimeout(e);
    }, [h]),
    (0, JSX.jsxs)("form", {
      className: "card",
      onSubmit: f,
      children: [
        (0, JSX.jsx)(Message, { error: v }),
        (0, JSX.jsx)("h2", { children: "Giấy phép được kiểm tra" }),
        n
          ? (0, JSX.jsxs)("p", {
              children: [
                (0, JSX.jsx)("strong", { children: n.permitNo }),
                " – ",
                n.organizationName,
                " – ",
                n.workName,
                " (",
                (0, formatKm)(n.kmStartM),
                " – ",
                (0, formatKm)(n.kmEndM),
                ") · ",
                n.officeName,
                " ",
                (0, JSX.jsx)("button", {
                  type: "button",
                  onClick: () => o(null),
                  children: "Đổi",
                }),
              ],
            })
          : (0, JSX.jsxs)(JSX.Fragment, {
              children: [
                (0, JSX.jsx)("label", {
                  htmlFor: "sp",
                  children: "Tìm giấy phép (số GP, đơn vị, công trình)",
                }),
                (0, JSX.jsx)("input", {
                  id: "sp",
                  value: h,
                  onChange: (e) => d(e.target.value),
                }),
                u.length > 0 &&
                  (0, JSX.jsx)("div", {
                    className: "checks",
                    style: { marginTop: ".5rem" },
                    children: u.map((e) =>
                      (0, JSX.jsxs)(
                        "button",
                        {
                          type: "button",
                          style: { textAlign: "left" },
                          onClick: () => {
                            (o(e), m([]));
                          },
                          children: [
                            e.permitNo,
                            " – ",
                            e.organizationName,
                            " – ",
                            e.workName,
                            " (",
                            e.officeName,
                            ")",
                          ],
                        },
                        e.id,
                      ),
                    ),
                  }),
              ],
            }),
        (0, JSX.jsx)("h2", {
          style: { marginTop: "1rem" },
          children: "Thông tin kiểm tra",
        }),
        (0, JSX.jsxs)("div", {
          className: "grid2",
          children: [
            (0, JSX.jsxs)("div", {
              children: [
                (0, JSX.jsx)("label", {
                  htmlFor: "d",
                  children: "Ngày kiểm tra",
                }),
                (0, JSX.jsx)("input", {
                  id: "d",
                  type: "date",
                  value: p.inspectDate,
                  onChange: (e) => N("inspectDate", e.target.value),
                  required: !0,
                }),
              ],
            }),
            (0, JSX.jsxs)("div", {
              children: [
                (0, JSX.jsx)("label", {
                  htmlFor: "s",
                  children: "Tình trạng đợt kiểm tra",
                }),
                (0, JSX.jsxs)("select", {
                  id: "s",
                  value: p.status,
                  onChange: (e) => N("status", e.target.value),
                  children: [
                    (0, JSX.jsx)("option", {
                      value: "DA_KIEM_TRA",
                      children: "Đã kiểm tra",
                    }),
                    (0, JSX.jsx)("option", {
                      value: "CHUA_KIEM_TRA",
                      children: "Chưa kiểm tra (kế hoạch)",
                    }),
                  ],
                }),
              ],
            }),
            (0, JSX.jsxs)("div", {
              children: [
                (0, JSX.jsx)("label", {
                  htmlFor: "l",
                  children: "Địa điểm kiểm tra",
                }),
                (0, JSX.jsx)("input", {
                  id: "l",
                  value: p.location,
                  onChange: (e) => N("location", e.target.value),
                }),
              ],
            }),
            (0, JSX.jsxs)("div", {
              children: [
                (0, JSX.jsx)("label", {
                  htmlFor: "i",
                  children: "Người thực hiện kiểm tra",
                }),
                (0, JSX.jsx)("input", {
                  id: "i",
                  value: p.inspectors,
                  onChange: (e) => N("inspectors", e.target.value),
                  required: !0,
                }),
              ],
            }),
            (0, JSX.jsxs)("div", {
              children: [
                (0, JSX.jsx)("label", {
                  htmlFor: "k1",
                  children: "Lý trình từ",
                }),
                (0, JSX.jsx)("input", {
                  id: "k1",
                  placeholder: "Km123+500",
                  value: p.kmFrom,
                  onChange: (e) => N("kmFrom", e.target.value),
                }),
              ],
            }),
            (0, JSX.jsxs)("div", {
              children: [
                (0, JSX.jsx)("label", {
                  htmlFor: "k2",
                  children: "Lý trình đến",
                }),
                (0, JSX.jsx)("input", {
                  id: "k2",
                  placeholder: "Km123+800",
                  value: p.kmTo,
                  onChange: (e) => N("kmTo", e.target.value),
                }),
              ],
            }),
          ],
        }),
        (0, JSX.jsx)("label", { htmlFor: "c", children: "Nội dung kiểm tra" }),
        (0, JSX.jsx)("textarea", {
          id: "c",
          rows: 2,
          value: p.content,
          onChange: (e) => N("content", e.target.value),
        }),
        (0, JSX.jsx)("label", {
          htmlFor: "a",
          children: "Tình trạng thi công thực tế",
        }),
        (0, JSX.jsx)("textarea", {
          id: "a",
          rows: 2,
          value: p.actualStatus,
          onChange: (e) => N("actualStatus", e.target.value),
        }),
        (0, JSX.jsx)("label", {
          htmlFor: "m",
          children: "Việc chấp hành các điều kiện trong giấy phép",
        }),
        (0, JSX.jsx)("textarea", {
          id: "m",
          rows: 2,
          value: p.compliance,
          onChange: (e) => N("compliance", e.target.value),
        }),
        (0, JSX.jsx)("label", { htmlFor: "r", children: "Kết quả kiểm tra" }),
        (0, JSX.jsx)("textarea", {
          id: "r",
          rows: 2,
          value: p.result,
          onChange: (e) => N("result", e.target.value),
        }),
        (0, JSX.jsx)("h2", {
          style: { marginTop: "1rem" },
          children: "Tồn tại, vi phạm phát hiện",
        }),
        x.map((e, t) =>
          (0, JSX.jsxs)(
            "div",
            {
              className: "card",
              style: { marginBottom: ".5rem" },
              children: [
                (0, JSX.jsx)("label", {
                  htmlFor: "fd".concat(t),
                  children: "Mô tả tồn tại",
                }),
                (0, JSX.jsx)("input", {
                  id: "fd".concat(t),
                  value: e.description,
                  onChange: (e) =>
                    j(
                      x.map((n, a) =>
                        a === t ? { ...n, description: e.target.value } : n,
                      ),
                    ),
                }),
                (0, JSX.jsxs)("div", {
                  className: "grid2",
                  children: [
                    (0, JSX.jsxs)("div", {
                      children: [
                        (0, JSX.jsx)("label", {
                          htmlFor: "fr".concat(t),
                          children: "Yêu cầu khắc phục",
                        }),
                        (0, JSX.jsx)("input", {
                          id: "fr".concat(t),
                          value: e.requirement,
                          onChange: (e) =>
                            j(
                              x.map((n, a) =>
                                a === t
                                  ? { ...n, requirement: e.target.value }
                                  : n,
                              ),
                            ),
                        }),
                      ],
                    }),
                    (0, JSX.jsxs)("div", {
                      children: [
                        (0, JSX.jsx)("label", {
                          htmlFor: "ft".concat(t),
                          children: "Thời hạn khắc phục",
                        }),
                        (0, JSX.jsx)("input", {
                          id: "ft".concat(t),
                          type: "date",
                          value: e.dueDate,
                          onChange: (e) =>
                            j(
                              x.map((n, a) =>
                                a === t ? { ...n, dueDate: e.target.value } : n,
                              ),
                            ),
                        }),
                      ],
                    }),
                  ],
                }),
                (0, JSX.jsx)("button", {
                  type: "button",
                  className: "danger",
                  style: { marginTop: ".5rem" },
                  onClick: () => j(x.filter((e, n) => n !== t)),
                  children: "Bỏ tồn tại này",
                }),
              ],
            },
            t,
          ),
        ),
        (0, JSX.jsx)("button", {
          type: "button",
          onClick: () =>
            j([...x, { description: "", requirement: "", dueDate: "" }]),
          children: "Thêm tồn tại",
        }),
        (0, JSX.jsx)("div", {
          className: "field-hint",
          children:
            "Ảnh hiện trường và biên bản được tải lên ở trang chi tiết sau khi lưu.",
        }),
        (0, JSX.jsx)("div", {
          style: { marginTop: "1rem" },
          children: (0, JSX.jsx)("button", {
            className: "primary",
            disabled: b,
            children: "Lưu đợt kiểm tra",
          }),
        }),
      ],
    })
  );
}
function h() {
  return (0, JSX.jsxs)(JSX.Fragment, {
    children: [
      (0, JSX.jsx)("div", {
        className: "page-head",
        children: (0, JSX.jsxs)("div", {
          children: [
            (0, JSX.jsx)("h1", { children: "Lập đợt kiểm tra hiện trường" }),
            (0, JSX.jsx)("p", {
              className: "sub",
              children: "Dùng được trên điện thoại tại hiện trường.",
            }),
          ],
        }),
      }),
      (0, JSX.jsx)(React.Suspense, {
        fallback: (0, JSX.jsx)("p", {
          className: "sub",
          children: "Đang tải…",
        }),
        children: (0, JSX.jsx)(o, {}),
      }),
    ],
  });
}
export { h as default };
