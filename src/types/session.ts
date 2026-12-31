export const roles = [
  "QUAN_TRI",
  "PHONG_QL_TCGT",
  "PHONG_QLBT",
  "VAN_PHONG",
] as const;
export type RoleCode = (typeof roles)[number];
export type User = {
  isSample?: boolean;
  id: string;
  username: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  roleCode: RoleCode;
  roleName: string;
  isOfficeScoped: boolean;
  officeIds: string[];
  mustChangePassword: boolean;
  permissions: string[];
};
export type Session = User & { sid: string };
export type Office = {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  isSample: boolean;
};
export type Account = Omit<
  User,
  "permissions" | "officeIds" | "isOfficeScoped"
> & {
  offices: Pick<Office, "id" | "name">[];
  isLocked: boolean;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};
export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
};
export type Matrix = {
  roles: { code: RoleCode; name: string; isOfficeScoped: boolean }[];
  permissions: { code: string; description: string }[];
  grants: { roleCode: RoleCode; permissionCode: string }[];
};
export type LogEntry = {
  id: string;
  at: string;
  entity: string;
  action: string;
  entityId: string | null;
  username: string | null;
  before: unknown;
  after: unknown;
};
