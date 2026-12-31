# Giai đoạn 6.1 · Cấu hình Next.js và PostgreSQL

## Chạy trên máy hiện tại

Giữ nguyên `.env.local` và `data/phase2`. Chạy `npm run dev` rồi mở [trang đăng nhập](http://127.0.0.1:3100/login). Nhấn Ctrl+C để dừng Next.js. Nếu PostgreSQL vẫn chạy, lần sau ứng dụng dùng lại cụm đó.

`predev` đọc biến môi trường bằng `@next/env`. Chỉ khi URL trỏ tới database `giayphep_phase2` của role `gp_web` trên localhost hoặc 127.0.0.1 cổng 55432 và đã có `data/phase2/pg/PG_VERSION`, tiến trình mới kiểm tra và bật cụm mẫu qua `pg_ctl`. Đặt `GP_LOCAL_AUTOSTART=false` để tự quản lý cụm. Nếu cần, đặt `PG_BIN` trỏ đến thư mục chứa `pg_ctl`.

| Lệnh | Công dụng |
|---|---|
| `npm run dev` | Chạy Next.js trên cổng 3100. Không chạy SQL migration hoặc seed |
| `npm run db:local:setup` | Thiết lập hoặc cập nhật cụm mẫu Windows bằng PowerShell 7 và PostgreSQL 18, gồm migration và nạp mẫu. Dùng cho máy mới chưa có `.env.local` hoặc máy đang dùng cấu hình mẫu |
| `npm run db:local:migrate` | Cập nhật cấu trúc cụm mẫu đang chạy bằng tài khoản local |
| `npm run db:local:seed` | Nạp dữ liệu mẫu vào cụm local đã được thiết lập |
| `npm run db:migrate` | Chạy migration trên database có sẵn do `DIRECT_DATABASE_URL` chỉ định |
| `npm run test:config` | Kiểm tra URL, TLS, pool và 62 API mà không kết nối database |

## Kết nối ngoài và chuẩn bị cho giai đoạn 6.2

Cài Node.js 24 và chạy `npm ci` trên máy mới. Đặt cấu hình riêng cho từng môi trường. Trên máy phát triển có thể dùng `.env.local`. Giữ một bản cấu hình local riêng trước khi thay đổi. Không commit tệp bí mật.

- `DATABASE_URL` là URL PostgreSQL của ứng dụng. Dùng role `gp_web` với quyền hạn chế. Với Supabase, chọn Transaction pooler cổng 6543 và dùng tên người dùng đúng định dạng của pooler. Mã hóa URL cho các ký tự đặc biệt trong mật khẩu.
- `DIRECT_DATABASE_URL` dành cho người quản trị khi chạy migration thủ công hoặc CI. Dùng Direct connection hoặc Session pooler cổng 5432. Giữ biến này ngoài môi trường web. Script dùng khóa theo phiên và từ chối cổng 6543.
- `PG_CA_CERT` nhận nội dung PEM của CA nếu máy chưa tin cậy chứng chỉ máy chủ. Có thể thay xuống dòng bằng `\n`. Kết nối từ xa luôn xác minh chứng chỉ. URL chỉ nhận tham số `sslmode` và `application_name`. Xem [hướng dẫn kết nối Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres).
- `DB_POOL_MAX` mặc định 2 mỗi tiến trình trên Vercel và 4 ở nơi khác. Cân đối tổng số kết nối theo giới hạn database và số tiến trình.
- `JWT_SECRET` cần khóa ngẫu nhiên riêng, tối thiểu 32 ký tự. `APP_URL` phải cùng origin với địa chỉ truy cập. Dùng HTTPS và `COOKIE_SECURE=true` trên cloud.

## Chạy migration có kiểm soát

1. Dùng database thử riêng đã có sẵn. Kiểm tra quyền truy cập schema `public` và cấu hình [Data API](https://supabase.com/docs/guides/api/securing-your-api) trước khi tạo bảng. Nếu chỉ kết nối qua `pg`, có thể tắt Data API.
2. Tạo role ứng dụng `gp_web` có LOGIN, không cấp superuser. Tài khoản chạy migration phải có quyền tạo bảng, view, function và cấp quyền cần thiết cho `gp_web`. Xác nhận đúng database đích và sao lưu trước khi cập nhật dữ liệu đã có.
3. Cấp `DIRECT_DATABASE_URL` riêng cho tiến trình quản trị, rồi chạy `npm run db:migrate`. Script kiểm tra bảng lịch sử và mã băm, áp dụng các migration còn thiếu theo thứ tự rồi cấp quyền cho `gp_web`. Mỗi migration có giao dịch riêng. Lệnh này không tự tạo tài khoản đăng nhập mẫu.
4. Chỉ cấp cấu hình web cho ứng dụng. Chạy `npm run dev` để kiểm tra kết nối. Chạy `npm run check` và `npm run build` trước khi triển khai. Tránh chạy bộ kiểm thử có ghi dữ liệu mẫu trên môi trường cloud.

## Phạm vi

Giai đoạn 6.1 mới chuẩn bị kết nối. Bộ kiểm thử dùng PostgreSQL tạm trên máy. Chưa xác minh quyền, chứng chỉ và kết nối thực tế trên Supabase. Phần đăng nhập vẫn giới hạn tài khoản mẫu. Tệp đính kèm và lịch cảnh báo vẫn cần các bước chuyển đổi riêng.
