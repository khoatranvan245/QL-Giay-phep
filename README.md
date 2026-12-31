# Giấy phép thi công

## Chạy ứng dụng

Mở `D:\qldb\giayphep-web` trong VS Code, mở terminal mới và chạy

```sh
npm run dev
```

Supabase đã có tài khoản admin và các bucket riêng tư. Xem [hướng dẫn đăng nhập lần đầu và cấu hình Vercel](docs/22-van-hanh-vercel.md). Tài khoản mẫu trên máy chỉ dùng được với database local. Xem [cấu hình và trạng thái database](docs/21-cau-hinh-postgresql.md).

Truy cập [trang đăng nhập](http://127.0.0.1:3100/login). Next.js dùng Node.js 24 và đọc `DATABASE_URL` từ môi trường. Khi chọn database mẫu, lệnh tự bật cụm PostgreSQL mẫu đã có tại cổng 55432 khi cần. Migration và nạp mẫu là các lệnh riêng. Nhấn **Ctrl+C** để dừng web. PostgreSQL tiếp tục chạy để dùng lại lần sau.

## Prisma và tài khoản đơn vị

Ứng dụng dùng Prisma Client 7 và adapter @prisma/adapter-pg qua src/lib/prisma.ts. Prisma quản lý pool kết nối và giao dịch. Schema 26 bảng nằm tại prisma/schema.prisma. Xem [quy ước truy vấn và kiểm thử](docs/23-prisma.md). Giữ db/migrations làm nguồn quản lý thay đổi database, bao gồm view, trigger, chỉ mục và ràng buộc. Không chạy prisma db push hoặc migrate reset vào Supabase.

- npm run prisma:validate kiểm tra schema. npm run prisma:generate tạo client, cũng chạy khi cài đặt và build.
- npm run db:units xem danh sách thiếu trên Supabase. npm run db:units -- --apply ghi trong một giao dịch. Script dừng nếu có tài khoản hoặc văn phòng xung đột và giữ mật khẩu tài khoản đã có.
- Bốn văn phòng III.1 đến III.4 tương ứng vp1 đến vp4. qltcgt và qlbt là tài khoản cấp phòng. Mật khẩu tạm riêng được lưu dưới data/tai-khoan-supabase.txt trên máy quản trị, tách biệt dữ liệu mẫu ở data/phase2. Bàn giao từng mật khẩu riêng, đổi khi đăng nhập lần đầu và xóa bản tạm khi hoàn tất.

## Hướng dẫn

- [Cấu hình PostgreSQL local hoặc từ xa và chạy migration](docs/21-cau-hinh-postgresql.md)

- [Chạy trên Windows](docs/16-chay-thu-nextjs.md) và [tài khoản theo đơn vị](docs/17-phan-quyen-va-tai-khoan.md)
- [Giấy phép, danh mục và đề xuất](docs/18-giay-phep-va-danh-muc.md)
- [Kiểm tra hiện trường, cảnh báo, tệp, Excel và báo cáo](docs/19-kiem-tra-canh-bao-bao-cao.md)
- [Phân quyền và mã xử lý từng API](docs/02-phan-quyen-api.md), [danh sách 62 API](docs/15-danh-sach-api.csv) và [phục hồi giao diện](docs/20-khoi-phuc-giao-dien.md)

## Kiểm thử

Chạy `npm run test:config` để kiểm tra cấu hình và đối chiếu API mà không cần database. Các bước sau dành riêng cho bản mẫu local.

1. Chạy `npm test` ở terminal thứ hai khi web đang mở. Bộ này kiểm tra dữ liệu mẫu, xác thực, giao diện và đối chiếu các phương thức cùng đường dẫn API với CSV.
2. Dừng web bằng Ctrl+C, giữ PostgreSQL chạy. Chạy `npm run build` rồi `npm run test:roles` để thử các vai trò và nghiệp vụ trên cơ sở dữ liệu tạm ở cổng PostgreSQL hiện tại. Máy chủ thử nghiệm dùng cổng 3199.
3. Chạy `npm run check` để kiểm tra TypeScript. Khi cần dừng PostgreSQL cục bộ, chạy `pwsh -NoProfile -File ./tools/local.ps1 stop` sau khi đóng web.

## Cấu trúc

- `src/app` chứa các trang và API. `src/components/windows` chứa giao diện. `src/services`, `src/lib` và `src/types` chứa nghiệp vụ, thư viện và kiểu dữ liệu.
- `db/migrations` và `scripts` quản lý cấu trúc PostgreSQL. `tools/local.ps1` là tiện ích riêng cho cụm mẫu Windows.
- `tests` chứa kiểm thử. `docs` chứa tài liệu và danh sách API.
- Bản tham chiếu, mã phục dựng trung gian, ảnh đối chiếu và công cụ chuyển đổi một lần nằm tại `D:\qldb\giayphep-archive-phase5` trên máy này. Ứng dụng không cần thư mục đó để chạy.

Chưa nhập dữ liệu nghiệp vụ thật. Giữ riêng `.env.local`, `data/` và `storage/`. Chưa triển khai Vercel, gửi email thật hoặc thiết lập sao lưu tự động. Xem [lộ trình triển khai](docs/15-lo-trinh-vercel.md).
