import type { Office } from "./session";
export const catalogs = {
  routes: "Tuyến đường",
  authorities: "Cơ quan cấp phép",
  organizations: "Đơn vị thi công",
  jurisdictions: "Địa bàn",
};
export type Kind = keyof typeof catalogs;
export type Entry = {
  id: string;
  code: string | null;
  name: string;
  isActive: boolean;
  officeId?: string | null;
  taxCode?: string | null;
  address?: string | null;
  roadClass?: string;
};
export type Options = Record<Kind, Entry[]> & { offices: Office[] };
export const statuses: Record<string, string> = {
  DANG_THI_CONG: "Đang thi công",
  SAP_HET_HAN: "Sắp hết hạn",
  DA_HET_HAN: "Đã hết hạn",
  CHUA_DEN: "Chưa đến hạn",
  DA_TAM_DUNG: "Đã tạm dừng",
  DA_THU_HOI: "Đã thu hồi",
  DA_HOAN_THANH: "Đã hoàn thành",
  DA_CHAM_DUT: "Đã chấm dứt",
  DA_HUY: "Đã hủy",
};
export const events: Record<string, string> = {
  GIA_HAN: "Gia hạn",
  DIEU_CHINH: "Điều chỉnh",
  TAM_DUNG: "Tạm dừng",
  TIEP_TUC: "Tiếp tục",
  THU_HOI: "Thu hồi",
  CHAM_DUT: "Chấm dứt",
  HOAN_THANH: "Hoàn thành",
};
export const terminal = [
  "DA_THU_HOI",
  "DA_CHAM_DUT",
  "DA_HOAN_THANH",
  "DA_HUY",
];
export const states: Record<string, string> = {
  CHO_XU_LY: "Chờ xử lý",
  DA_DUYET: "Đã duyệt",
  TU_CHOI: "Từ chối",
};
export const actions: Record<string, string> = {
  CREATE: "Tạo mới",
  UPDATE: "Cập nhật",
  VOID: "Hủy do nhập nhầm",
  CONFIRM: "Xác nhận",
  REQUEST_CREATE: "Gửi đề xuất",
  REQUEST_APPROVE: "Duyệt đề xuất",
  REQUEST_REJECT: "Từ chối đề xuất",
  ...Object.fromEntries(
    Object.entries(events).map(([k, v]) => ["EVENT_" + k, v]),
  ),
};
export type Permit = {
  id: string;
  code: string;
  permitNo: string;
  workName: string;
  startDate: string;
  endDate: string;
  effectiveEndDate: string;
  kmStartM: number;
  kmEndM: number;
  status: string;
  route: string;
  organization: string;
  officeId: string;
  officeName: string;
  confirmed: boolean;
  version: number;
  issueDate: string;
  authorityId: string;
  authorityName: string;
  issuerType: string;
  organizationId: string;
  routeId: string;
  jurisdictionId: string | null;
  jurisdictionName: string | null;
  conditions: string | null;
  content: string | null;
  progressNote: string | null;
  progressPercent: number | null;
  voidReason: string | null;
  inspectionsCount: number;
  isExtended: boolean;
};
export type Change = {
  id: string;
  docNo: string | null;
  docDate: string | null;
  newEndDate: string | null;
  note: string | null;
  createdAt: string;
  createdByName: string;
};
export type Proposal = Change & {
  requestType: string;
  status: string;
  response: string | null;
  handledByName: string | null;
  handledAt: string | null;
};
export type QueueItem = Proposal &
  Pick<Permit, "permitNo" | "workName" | "officeName"> & { permitId: string };
export type Detail = Permit & {
  files: { id: string; fileName: string; kind: string }[];
  inspections: { id: string; code: string; inspectDate: string }[];
  events: (Change & { eventType: string })[];
  requests: Proposal[];
  history: { id: string; at: string; action: string; username: string }[];
};
export type Count = { status: string; issuerType: string; n: number };
export const date = (v?: string | null) =>
  v ? v.slice(0, 10).split("-").reverse().join("/") : "—";
export const km = (v: number) =>
  "Km" + Math.floor(v / 1000) + "+" + String(v % 1000).padStart(3, "0");
