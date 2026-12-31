"use client";
// Phục dựng từ mô-đun 7692 của bản Windows. Tên biến cục bộ đã rút gọn.
import * as JSX from "react/jsx-runtime";
import * as React from "react";
import Link from "next/link";
import { useCurrentUser } from "./shared/session.js";
import { useCatalogs, Select, BarChart, MonthlyChart } from "./shared/ui.js";
import { request } from "./shared/api.js";
import { formatDate } from "./shared/labels.js";
function o() {
  let e = (0, useCurrentUser)(),
    t = (0, useCatalogs)(),
    [n, i] = (0, React.useState)({ from: "", to: "", officeId: "" }),
    [o, u] = (0, React.useState)(null),
    [m, p] = (0, React.useState)(""),
    [x, g] = (0, React.useState)(null);
  (0, React.useEffect)(() => {
    (0, request)("/permits/requests/list?pageSize=1")
      .then((e) => g(e.total))
      .catch(() => {});
  }, []);
  let j = (0, React.useCallback)(() => {
    let e = new URLSearchParams(
      Object.entries(n).filter((e) => {
        let [, t] = e;
        return t;
      }),
    );
    (0, request)("/reports/dashboard?".concat(e))
      .then(u)
      .catch((e) => p(e.message));
  }, [n]);
  if (
    ((0, React.useEffect)(() => {
      j();
    }, [j]),
    m)
  )
    return (0, JSX.jsx)("div", { className: "alert error", children: m });
  if (!o) return (0, JSX.jsx)("p", { className: "sub", children: "Đang tải…" });
  let N = o.counts,
    b = function (e, t, n) {
      let s =
        arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : "";
      return (0, JSX.jsxs)(Link, {
        className: "stat ".concat(s),
        href: n,
        children: [
          (0, JSX.jsx)("div", { className: "n", children: e }),
          (0, JSX.jsx)("div", { className: "l", children: t }),
        ],
      });
    };
  return (0, JSX.jsxs)(JSX.Fragment, {
    children: [
      (0, JSX.jsx)("div", {
        className: "page-head",
        children: (0, JSX.jsxs)("div", {
          children: [
            (0, JSX.jsx)("h1", { children: "Tổng quan" }),
            (0, JSX.jsxs)("p", {
              className: "sub",
              children: [
                "office" === o.scope
                  ? "Số liệu thuộc địa bàn Văn phòng được phân công."
                  : "Số liệu toàn bộ giấy phép trong phạm vi quản lý của Khu.",
                " Bấm vào từng ô để xem danh sách.",
              ],
            }),
          ],
        }),
      }),
      (0, JSX.jsxs)("div", {
        className: "toolbar",
        children: [
          (0, JSX.jsx)("label", {
            htmlFor: "df",
            style: { margin: 0, alignSelf: "center" },
            children: "Ngày cấp từ",
          }),
          (0, JSX.jsx)("input", {
            id: "df",
            type: "date",
            value: n.from,
            onChange: (e) => i({ ...n, from: e.target.value }),
          }),
          (0, JSX.jsx)("label", {
            htmlFor: "dt",
            style: { margin: 0, alignSelf: "center" },
            children: "đến",
          }),
          (0, JSX.jsx)("input", {
            id: "dt",
            type: "date",
            value: n.to,
            onChange: (e) => i({ ...n, to: e.target.value }),
          }),
          !e.isOfficeScoped &&
            (0, JSX.jsx)(Select, {
              value: n.officeId,
              onChange: (e) => i({ ...n, officeId: e }),
              items: t.offices,
              placeholder: "Tất cả Văn phòng",
            }),
        ],
      }),
      (0, JSX.jsxs)("div", {
        className: "stats",
        children: [
          b(N.total, "Tổng số giấy phép đang quản lý", "/permits"),
          b(N.khu, "Do Khu QLĐB III cấp", "/permits?issuerType=KHU"),
          b(N.khac, "Do cơ quan khác cấp", "/permits?issuerType=KHAC"),
          b(
            N.dangThiCong,
            "Đang thi công",
            "/permits?status=DANG_THI_CONG",
            "ok",
          ),
          b(N.sapHetHan, "Sắp hết hạn", "/alerts?bucket=sap_het_han", "warn"),
          b(N.daHetHan, "Đã hết hạn", "/alerts?bucket=da_het_han", "bad"),
          b(
            N.daHoanThanh,
            "Đã hoàn thành",
            "/permits?status=DA_HOAN_THANH",
            "ok",
          ),
          b(
            N.chuaKiemTra,
            "Đang thi công, chưa được kiểm tra",
            "/permits?noInspection=true",
            "warn",
          ),
          b(
            N.coTonTai,
            "Giấy phép phát hiện tồn tại, vi phạm",
            "/permits?anyFindings=true",
            "warn",
          ),
          b(
            N.chuaKhacPhuc,
            "Giấy phép còn tồn tại chưa khắc phục",
            "/permits?openFindings=true",
            "bad",
          ),
          b(
            N.quaHanKhacPhuc,
            "Tồn tại quá hạn khắc phục",
            "/findings?mode=overdue",
            "bad",
          ),
          b(
            N.choXacNhan,
            "Giấy phép chờ Phòng xác nhận",
            "/permits?unconfirmed=true",
          ),
          null !== x &&
            b(
              x,
              "Đề xuất của Văn phòng chờ xử lý",
              "/requests",
              x ? "warn" : "",
            ),
        ],
      }),
      (0, JSX.jsxs)("div", {
        className: "card",
        style: { marginBottom: "1rem" },
        children: [
          (0, JSX.jsx)("h2", { children: "Cảnh báo cần xử lý" }),
          o.expiring.length
            ? (0, JSX.jsx)("div", {
                className: "table-wrap",
                children: (0, JSX.jsxs)("table", {
                  children: [
                    (0, JSX.jsx)("thead", {
                      children: (0, JSX.jsxs)("tr", {
                        children: [
                          (0, JSX.jsx)("th", { children: "Giấy phép" }),
                          (0, JSX.jsx)("th", { children: "Đơn vị thi công" }),
                          (0, JSX.jsx)("th", { children: "Văn phòng" }),
                          (0, JSX.jsx)("th", { children: "Hạn" }),
                          (0, JSX.jsx)("th", { children: "Tình trạng" }),
                        ],
                      }),
                    }),
                    (0, JSX.jsx)("tbody", {
                      children: o.expiring.map((e) =>
                        (0, JSX.jsxs)(
                          "tr",
                          {
                            children: [
                              (0, JSX.jsx)("td", {
                                children: (0, JSX.jsx)(Link, {
                                  href: "/permits/".concat(e.id),
                                  children: e.permitNo,
                                }),
                              }),
                              (0, JSX.jsx)("td", {
                                children: e.organizationName,
                              }),
                              (0, JSX.jsx)("td", { children: e.officeName }),
                              (0, JSX.jsx)("td", {
                                children: (0, formatDate)(e.effectiveEndDate),
                              }),
                              (0, JSX.jsx)("td", {
                                children: (0, JSX.jsx)("span", {
                                  className: "badge ".concat(
                                    e.daysLeft < 0 ? "bad" : "warn",
                                  ),
                                  children:
                                    e.daysLeft < 0
                                      ? "Quá hạn ".concat(-e.daysLeft, " ngày")
                                      : "Còn ".concat(e.daysLeft, " ngày"),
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
              })
            : (0, JSX.jsx)("p", {
                className: "sub",
                children: "Không có giấy phép sắp hết hạn hoặc đã hết hạn.",
              }),
          (0, JSX.jsx)("p", {
            style: { marginBottom: 0 },
            children: (0, JSX.jsx)(Link, {
              href: "/alerts",
              children: "Xem toàn bộ cảnh báo →",
            }),
          }),
        ],
      }),
      (0, JSX.jsxs)("div", {
        className: "charts",
        children: [
          (0, JSX.jsxs)("div", {
            className: "card",
            children: [
              (0, JSX.jsx)("h2", { children: "Theo trạng thái giấy phép" }),
              (0, JSX.jsx)(BarChart, {
                items: o.byStatus,
                href: (e) => "/permits?status=".concat(e),
              }),
            ],
          }),
          (0, JSX.jsxs)("div", {
            className: "card",
            children: [
              (0, JSX.jsx)("h2", { children: "Theo Văn phòng" }),
              (0, JSX.jsx)(BarChart, {
                items: o.byOffice.map((e) => ({ label: e.label, n: e.tong })),
              }),
            ],
          }),
          (0, JSX.jsxs)("div", {
            className: "card",
            children: [
              (0, JSX.jsx)("h2", { children: "Theo tuyến đường" }),
              (0, JSX.jsx)(BarChart, { items: o.byRoute }),
            ],
          }),
          (0, JSX.jsxs)("div", {
            className: "card",
            children: [
              (0, JSX.jsx)("h2", { children: "Theo địa bàn" }),
              (0, JSX.jsx)(BarChart, { items: o.byJurisdiction }),
            ],
          }),
          (0, JSX.jsxs)("div", {
            className: "card",
            children: [
              (0, JSX.jsx)("h2", { children: "Theo cơ quan cấp phép" }),
              (0, JSX.jsx)(BarChart, { items: o.byAuthority }),
            ],
          }),
          (0, JSX.jsxs)("div", {
            className: "card",
            children: [
              (0, JSX.jsx)("h2", {
                children: "Theo đơn vị thi công (10 đơn vị nhiều nhất)",
              }),
              (0, JSX.jsx)(BarChart, { items: o.byOrganization }),
            ],
          }),
          (0, JSX.jsxs)("div", {
            className: "card",
            children: [
              (0, JSX.jsx)("h2", { children: "Kết quả kiểm tra hiện trường" }),
              (0, JSX.jsx)(BarChart, { items: o.inspectionResults }),
            ],
          }),
          (0, JSX.jsxs)("div", {
            className: "card",
            children: [
              (0, JSX.jsx)("h2", {
                children: "Theo thời gian cấp phép (tháng)",
              }),
              (0, JSX.jsx)(MonthlyChart, { items: o.byMonth }),
            ],
          }),
        ],
      }),
      (0, JSX.jsx)("p", {
        className: "sub",
        style: { marginTop: "1rem" },
        children:
          "Quy ước: “chưa được kiểm tra” là giấy phép đang thi công, sắp hoặc đã hết hạn mà chưa có đợt kiểm tra nào được thực hiện. Các chỉ số tồn tại đếm theo số giấy phép.",
      }),
    ],
  });
}
export { o as default };
