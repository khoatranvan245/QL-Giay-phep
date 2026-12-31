"use client";
import { useState, useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { User } from "@/types/session";
import { UserContext } from "./shared/session.js";
import { api, errorText } from "@/lib/api-client";
const menu: { href: string; label: string; perm?: string; group?: string }[] = [
  { href: "/dashboard", label: "Tổng quan" },
  {
    href: "/permits",
    label: "Giấy phép thi công",
    perm: "permit.read",
    group: "Nghiệp vụ",
  },
  {
    href: "/alerts",
    label: "Cảnh báo thời hạn",
    perm: "alert.read",
    group: "Nghiệp vụ",
  },
  {
    href: "/inspections",
    label: "Kiểm tra hiện trường",
    perm: "inspection.read",
    group: "Nghiệp vụ",
  },
  {
    href: "/requests",
    label: "Đề xuất của Văn phòng",
    perm: "permit.read",
    group: "Nghiệp vụ",
  },
  {
    href: "/findings",
    label: "Tồn tại và khắc phục",
    perm: "inspection.read",
    group: "Nghiệp vụ",
  },
  {
    href: "/reports",
    label: "Báo cáo thống kê",
    perm: "report.view",
    group: "Nghiệp vụ",
  },
  {
    href: "/offices",
    label: "Văn phòng",
    perm: "catalog.read",
    group: "Danh mục",
  },
  {
    href: "/catalogs/import",
    label: "Nhập danh mục từ Excel",
    perm: "catalog.manage",
    group: "Danh mục",
  },
  {
    href: "/catalogs/routes",
    label: "Tuyến đường",
    perm: "catalog.read",
    group: "Danh mục",
  },
  {
    href: "/catalogs/authorities",
    label: "Cơ quan cấp phép",
    perm: "catalog.read",
    group: "Danh mục",
  },
  {
    href: "/catalogs/organizations",
    label: "Đơn vị thi công",
    perm: "catalog.read",
    group: "Danh mục",
  },
  {
    href: "/catalogs/jurisdictions",
    label: "Địa bàn",
    perm: "catalog.read",
    group: "Danh mục",
  },
  {
    href: "/users",
    label: "Người dùng",
    perm: "user.manage",
    group: "Hệ thống",
  },
  {
    href: "/system",
    label: "Tình trạng hệ thống",
    perm: "system.config",
    group: "Hệ thống",
  },
  {
    href: "/roles",
    label: "Ma trận phân quyền",
    perm: "role.view",
    group: "Hệ thống",
  },
  {
    href: "/audit",
    label: "Nhật ký hệ thống",
    perm: "audit.view",
    group: "Hệ thống",
  },
];
export default function Shell({
  user,
  children,
}: {
  user: User;
  children: ReactNode;
}) {
  const current = usePathname();
  const [open, setOpen] = useState(false),
    [err, setErr] = useState("");
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const hide = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", hide);
    const list = nav.current,
      link = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (
      list &&
      link &&
      link.getBoundingClientRect().bottom > list.getBoundingClientRect().bottom
    )
      list.scrollTop +=
        link.getBoundingClientRect().bottom -
        list.getBoundingClientRect().bottom;
    return () => window.removeEventListener("keydown", hide);
  }, [current]);
  async function logout() {
    try {
      await api("auth/logout", {});
      location.replace("/login");
    } catch (e) {
      setErr(errorText(e));
    }
  }
  const items = user.mustChangePassword
    ? []
    : menu.filter((item) => !item.perm || user.permissions.includes(item.perm));
  return (
    <UserContext.Provider value={user}>
      {user.isSample && !user.mustChangePassword && (
        <div className="sample-banner" role="status">
          Hệ thống đang chứa DỮ LIỆU MẪU (gắn nhãn [MẪU]) phục vụ chạy thử.
          Không dùng cho công việc chính thức.
        </div>
      )}
      <div className="topbar">
        <button
          aria-label="Mở menu"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          ☰ Menu
        </button>
        <strong>Giấy phép thi công</strong>
      </div>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <div className="shell">
        <aside className={open ? "side open" : "side"}>
          <div className="brand">
            Quản lý giấy phép thi công<small>Khu Quản lý đường bộ III</small>
          </div>
          <nav className="nav" ref={nav} aria-label="Menu chính">
            {items.map(({ href, label, group }, i) => (
              <div key={href}>
                {group && items[i - 1]?.group !== group && (
                  <div className="group">{group}</div>
                )}
                <Link
                  href={href}
                  prefetch={false}
                  onClick={() => setOpen(false)}
                  aria-current={
                    current === href || current.startsWith(href + "/")
                      ? "page"
                      : undefined
                  }
                >
                  {label}
                </Link>
              </div>
            ))}
          </nav>
          <div className="userbox">
            <div className="name">{user.fullName}</div>
            <div className="role">{user.roleName}</div>
            <div className="actions">
              <Link href="/change-password" onClick={() => setOpen(false)}>
                <button type="button" className="ghost-light">
                  Đổi mật khẩu
                </button>
              </Link>
              <button className="ghost-light" onClick={logout}>
                Đăng xuất
              </button>
            </div>
            {err && <p role="alert">{err}</p>}
          </div>
        </aside>
        <main className="main">{children}</main>
      </div>
    </UserContext.Provider>
  );
}
