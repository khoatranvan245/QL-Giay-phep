# Giai đoạn 2 · Chạy thử trên Windows

Xem [Giai đoạn 3](17-phan-quyen-va-tai-khoan.md) để đăng nhập theo đơn vị hoặc quản trị. Hướng dẫn dưới đây dành cho tài khoản thử nghiệm ban đầu.

Từ thư mục `D:\qldb\giayphep-web`, mở terminal mới trong VS Code và chạy `npm run dev`. Đợi Next.js sẵn sàng rồi truy cập [ứng dụng](http://127.0.0.1:3100/login). Tài khoản `demo.gp` có mật khẩu trong `data\phase2\tai-khoan.txt`. Nhấn Ctrl+C để dừng web. PostgreSQL tiếp tục chạy và được dùng lại lần sau.

## Thử một hồ sơ

1. Đăng nhập và chọn **Giấy phép thi công → Thêm giấy phép**. Điền một số mới, tên công trình mẫu, thời hạn và lý trình theo mét. Ví dụ 12500 tương ứng Km12+500.
2. Nhấn **Lưu giấy phép**, tải lại trang, nhập số vừa tạo vào ô tìm kiếm rồi mở dòng kết quả. Trạng thái được tính theo ngày Việt Nam từ view PostgreSQL.
3. Thử nhập lại cùng số để kiểm tra báo trùng. Chọn một thẻ trạng thái để lọc. Bấm biểu tượng đăng xuất ở góc phải sau khi dùng.

Chỉ dùng dữ liệu giả. Hai hồ sơ `01/GP-MAU` và `02/GP-MAU` do kiểm thử tạo. Từ [Giai đoạn 4](18-giay-phep-va-danh-muc.md), chọn tuyến, đơn vị thi công, cơ quan cấp, Văn phòng và ngày cấp theo hồ sơ. Vai trò mẫu Phòng QL,TCGT có quyền xác nhận nên giấy phép được xác nhận khi tạo.

## Thành phần

- Ứng dụng dùng Next.js App Router, TypeScript, React, pg, bcryptjs và jose. Mở thư mục gốc có package.json, next.config.ts và src/. Cài đặt được khóa phiên bản bằng package-lock.json. Máy này dùng Node.js 24.18.0 từ NVM và PowerShell 7.
- PostgreSQL 18 chạy thành cụm riêng tại `127.0.0.1:55432`, cơ sở dữ liệu `giayphep_phase2`. Thư mục dữ liệu ở `data/phase2/pg`. Không cần dịch vụ PostgreSQL mặc định hoặc bộ cài GiayPhep-Windows-x64. Tài khoản `gp_owner` dùng khi thiết lập, `gp_web` dùng cho ứng dụng.
- Script chạy lần lượt 9 migration nguyên gốc, kiểm tra SHA-256 ở lần sau. 25 bảng nghiệp vụ và 1 bảng lịch sử migration. Dùng `npm run db:local:setup` để thiết lập cụm mẫu mới trên Windows. [Cấu hình kết nối ngoài](21-cau-hinh-postgresql.md) sử dụng lệnh migration riêng.
- Nhật ký PostgreSQL nằm trong `data/phase2/postgres.log`. Không đưa thư mục data, tệp .env.local hoặc mật khẩu vào Git, kho chia sẻ hay gói triển khai.
- [Kiểm tra dịch vụ](http://127.0.0.1:3100/api/health) trả về trạng thái ok khi đọc được view giấy phép. Theo dõi API đã chuyển tại [danh sách API](15-danh-sach-api.csv). Các API ghi yêu cầu JSON và tiêu đề X-Requested-With bằng XMLHttpRequest.

## Cấu hình và dữ liệu tại máy

- Tệp `.env.local` nằm cùng cấp với `package.json`. Tệp `.env.example` chỉ liệt kê biến cấu hình. Không sao chép mật khẩu hoặc khóa ứng dụng vào tệp mẫu.
- Chạy lệnh từ thư mục gốc. Các script tìm `db/migrations` và `data/phase2` theo vị trí tệp script, nên không cần chuyển dữ liệu PostgreSQL khi sắp xếp lại mã.
- Bản trước khi đổi cấu trúc nằm tại `../giayphep-archive-phase5/data/phase2/before-root/` trên máy này. Bản đó giữ mã cũ, thư mục build và bản sao script điều khiển. Thư viện và `.env.local` đã chuyển lên gốc. Đây chỉ là bản đối chiếu, không dùng để khôi phục cơ sở dữ liệu.
- `tsconfig.json` giới hạn phạm vi kiểm tra kiểu của ứng dụng. `.vercelignore` loại dữ liệu trên máy, mã tham chiếu, mã phục dựng và tài liệu nội bộ khi đóng gói bằng Vercel CLI. Khi dùng Git, hãy kiểm tra danh sách tệp trước khi đẩy lên kho riêng tư.

## Phát triển cục bộ

`npm run dev` tự bật cụm PostgreSQL mẫu đã khởi tạo khi cần và chạy Next.js trên cổng 3100. Giữ terminal mở khi sử dụng. Next.js tự cập nhật khi lưu thay đổi. Nhật ký web hiển thị trong terminal. Để dừng cả PostgreSQL sau khi thoát web, có thể chạy `pwsh -NoProfile -File .\tools\local.ps1 stop`.

Bộ thử trong `tests` yêu cầu ứng dụng đã chạy. Nó kiểm tra cấu trúc cơ sở dữ liệu, xác thực, phiên bị thu hồi, kiểm tra đầu vào, giao dịch tạo giấy phép, nhật ký và giao diện. Có thể đặt CHROME_PATH trỏ đến Chromium nếu máy thiếu bộ trình duyệt Playwright. Khi thiếu trình duyệt, phần kiểm thử trình duyệt sẽ được đánh dấu bỏ qua.

## Giới hạn

Đây là bản mẫu chạy cục bộ. Ứng dụng chỉ cho đăng nhập bằng tài khoản mẫu. Đã có bốn vai trò từ Giai đoạn 3. Đã đối chiếu 62 API trên bản cục bộ. Xem [phạm vi giai đoạn 5](19-kiem-tra-canh-bao-bao-cao.md). Chưa kiểm thử tải, rà soát bảo mật toàn hệ thống hay triển khai Vercel. Trước khi đưa lên cloud, tách cấu hình môi trường, bổ sung quy trình migration cho dịch vụ PostgreSQL đích, thiết lập APP_URL theo tên miền HTTPS và kiểm tra quyền truy cập. Không đưa dữ liệu thật lên cloud trong giai đoạn này.
