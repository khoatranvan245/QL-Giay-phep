// Dựng lại từ server/app/page.js
import "./globals.css";
export const metadata = {
  robots: { index: false, follow: false },
  title: "Quản lý giấy phép thi công – Khu QLĐB III",
};
export const viewport = { width: "device-width", initialScale: 1 };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
