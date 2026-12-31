"use client";
// Phục dựng từ mô-đun 7988 của bản Windows. Tên biến cục bộ đã rút gọn.

let a = {
    DA_HUY: ["Đã hủy (nhập nhầm)", "bad"],
    CHUA_DEN: ["Chưa đến thời gian thi công", ""],
    DANG_THI_CONG: ["Đang trong thời gian thi công", "ok"],
    SAP_HET_HAN: ["Sắp hết hạn", "warn"],
    DA_HET_HAN: ["Đã hết hạn", "bad"],
    DA_HOAN_THANH: ["Đã hoàn thành", "ok"],
    DA_TAM_DUNG: ["Đã tạm dừng", "warn"],
    DA_THU_HOI: ["Đã thu hồi", "bad"],
    DA_CHAM_DUT: ["Đã chấm dứt hiệu lực", "bad"],
  },
  s = { KHU: "Khu QLĐB III cấp", KHAC: "Cơ quan khác cấp" },
  l = {
    GIA_HAN: "Gia hạn",
    DIEU_CHINH: "Điều chỉnh",
    TAM_DUNG: "Tạm dừng",
    TIEP_TUC: "Tiếp tục thi công",
    THU_HOI: "Thu hồi",
    CHAM_DUT: "Chấm dứt hiệu lực",
    HOAN_THANH: "Hoàn thành",
  },
  i = {
    CHUA_KIEM_TRA: ["Chưa kiểm tra", ""],
    DA_KIEM_TRA: ["Đã kiểm tra", "ok"],
    CO_TON_TAI: ["Có tồn tại cần khắc phục", "warn"],
    DANG_KHAC_PHUC: ["Đang khắc phục", "warn"],
    DA_KHAC_PHUC: ["Đã khắc phục (chờ xác nhận)", "ok"],
    CHUA_KHAC_PHUC: ["Chưa khắc phục", "bad"],
    DA_HOAN_THANH: ["Đã hoàn thành xử lý", "ok"],
  },
  c = {
    CAN_KHAC_PHUC: ["Cần khắc phục", "warn"],
    DANG_KHAC_PHUC: ["Đang khắc phục", "warn"],
    DA_KHAC_PHUC: ["Đã khắc phục, chờ xác nhận", "ok"],
    CHUA_KHAC_PHUC: ["Chưa khắc phục", "bad"],
    DA_HOAN_THANH: ["Đã hoàn thành xử lý", "ok"],
  },
  h = {
    CHO_XU_LY: ["Chờ Phòng xử lý", "warn"],
    DA_DUYET: ["Đã duyệt", "ok"],
    TU_CHOI: ["Bị từ chối", "bad"],
  },
  r = {
    CHUA_XU_LY: "Chưa xử lý",
    DA_DON_DOC: "Đã đôn đốc",
    DA_PHAN_HOI: "Đã có phản hồi",
    DONG: "Đã đóng",
  },
  d = (e) =>
    null == e
      ? ""
      : "Km"
          .concat(Math.floor(e / 1e3), "+")
          .concat(String(e % 1e3).padStart(3, "0"));
function o(e) {
  let t = e.trim();
  if (!t) return null;
  let n = /^(?:km)?\s*(\d+)\s*\+\s*(\d{1,3})$/i.exec(t);
  return n ? 1e3 * Number(n[1]) + Number(n[2].padEnd(3, "0")) : null;
}
let u = (e) => (e ? e.slice(0, 10).split("-").reverse().join("/") : "");
export {
  h as requestStatus,
  s as issuerType,
  d as formatKm,
  r as alertHandling,
  o as parseKm,
  a as permitStatus,
  c as findingStatus,
  l as events,
  u as formatDate,
  i as inspectionStatus,
};
