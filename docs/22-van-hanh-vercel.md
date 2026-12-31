# Giai đoạn 6.3–6.7 · Vận hành và triển khai Vercel

## Trước khi kết nối Vercel

Chạy `npm run dev` rồi mở [đăng nhập](http://127.0.0.1:3100/login). Tài khoản `admin` đã có trên Supabase. Mật khẩu tạm ở `data/admin-supabase.txt` trên máy quản trị. Đổi mật khẩu ngay khi đăng nhập, xóa tệp tạm sau khi đổi và cất mật khẩu mới trong trình quản lý mật khẩu. Không chia sẻ tài khoản quản trị.

Trong **Văn phòng**, thêm đơn vị theo mã và tên chính thức. Trong **Người dùng**, tạo tài khoản theo vai trò và gán đơn vị. Kiểm tra danh mục trước khi nhập hồ sơ. Tài khoản mẫu chỉ dùng với database mẫu cục bộ.

## Vercel

1. Kiểm tra `git status`. Đưa thay đổi đã duyệt lên nhánh Git cần triển khai. Không đưa `data/`, `.env.local`, `.env.migration.local` hoặc các bản sao lưu lên Git hay Vercel.
2. Import repository trong Vercel, chọn thư mục chứa `package.json` làm gốc, Next.js, Node.js 24, `npm ci` và `npm run build`. Không chạy migration, seed hay tạo admin trong bước build.
3. Đặt biến môi trường riêng cho Production. Preview nên trỏ tới dự án thử riêng. Chỉ cấp khóa server cho môi trường tin cậy.
4. Kiểm tra tên miền trước khi đăng nhập. Khi thay đổi biến, triển khai lại. [Biến môi trường Vercel](https://vercel.com/docs/environment-variables).

| Biến | Giá trị |
|---|---|
| `DATABASE_URL` | Kết nối gp_web cổng 6543 trong .env.local |
| `PG_CA_CERT` | PEM của Supabase, giữ xuống dòng hoặc dùng `\n` |
| `DB_POOL_MAX` | Bắt đầu với 2 kết nối mỗi tiến trình |
| `JWT_SECRET` | Chuỗi ngẫu nhiên riêng cho môi trường, tối thiểu 32 ký tự |
| `APP_URL` | Đúng origin HTTPS mà trình duyệt dùng, gồm cả tên miền. Không dùng localhost |
| `COOKIE_SECURE` | `true` |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | URL và khóa server của cùng dự án. Không đặt tiền tố NEXT_PUBLIC_ |
| `CRON_SECRET` | Khóa ngẫu nhiên riêng, tối thiểu 32 ký tự |
| `GP_EMAIL_ENABLED`, `GP_DIGEST_ENABLED` | `false` cho đến khi cấu hình và xác nhận SMTP |

## Storage

`npm run storage:setup` kiểm tra hoặc tạo các bucket riêng tư. Hai bucket chính là `permit-files` và `inspection-files`. Tệp trên 4 MiB đi qua URL tải lên có chữ ký trong bucket `gp-upload-temp`. Máy chủ kiểm tra lại quyền, giới hạn 20 MiB và định dạng sau khi nhận tệp. Tệp tạm gắn với người dùng. Tệp bỏ dở quá 3 giờ được dọn trong lần chạy Cron sau, tối đa 1.000 tệp mỗi lần. Kiểm tra cả tải tệp lớn và nhập Excel trên tên miền Vercel vì [giới hạn kích thước yêu cầu](https://vercel.com/docs/functions/limitations).

## Cảnh báo và email

`vercel.json` khai báo `GET /cron/refresh` lúc 00:00 UTC, tương ứng 07:00 Việt Nam mỗi ngày. [Vercel Cron](https://vercel.com/docs/cron-jobs/manage-cron-jobs) gửi Authorization Bearer từ CRON_SECRET. Dịch vụ chỉ chạy theo lịch sau khi deploy Production. Kiểm tra lịch và log trong dashboard. Thời điểm thực tế phụ thuộc gói dịch vụ.

Khi có SMTP, cấu hình `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` và `DIGEST_HOUR=7`. Thử trên môi trường có tài khoản nhận thử được phép trước khi bật cả hai cờ email. Đối chiếu nhật ký gửi theo ngày và người nhận. Không thử gửi tới danh sách người dùng thật khi chưa được phép.

## Kiểm tra và khôi phục

- `npm run check`, `npm run test:config` và `npm run build` kiểm tra mã, các tuyến API gốc và bản build.
- `npm run test:roles` và `npm run test:real` dùng cụm PostgreSQL local cổng 55432 và database tạm. Bộ thứ hai đặt cờ dữ liệu chính thức trên dữ liệu giả. Cả hai cần bản build và Chromium. Không chạy đồng thời vì dùng chung cổng 3199.
- `npm run test:storage` ghi tệp kiểm thử có tên ngẫu nhiên trên Supabase đang cấu hình, kiểm tra nội dung, quyền đọc và xóa tệp thử. `npm run test:restore` cần pg_dump và pg_restore trong PATH hoặc PG_BIN, tạo hai database tạm trên cụm local rồi xóa chúng.
- Sau khi deploy, kiểm tra `/api/health`, cookie HTTPS, đăng nhập, đổi mật khẩu, menu từng vai trò, quyền giữa các đơn vị, tệp, Excel/PDF và Cron. Dùng dữ liệu thử ở Preview. Thử tải đồng thời trước khi mở rộng số đơn vị.
- Kiểm tra lịch sao lưu PostgreSQL của gói Supabase, thiết lập sao lưu riêng cho nội dung Storage. Ghi nhận mốc thời gian chung. Phục hồi thử vào dự án cách ly, đối chiếu số hồ sơ và mã SHA-256 của các tệp với metadata trước khi chuyển kết nối. Diễn tập local chưa xác nhận phục hồi được dữ liệu cloud.
