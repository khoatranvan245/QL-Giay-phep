# Prisma trong ứng dụng Giấy phép thi công

## Phạm vi

- Mọi truy vấn ứng dụng trong src/ đi qua Prisma Client. Adapter PostgreSQL dùng DATABASE_URL, PG_CA_CERT và DB_POOL_MAX. Kết nối được khởi tạo khi có truy vấn đầu tiên, dùng lại trong cùng tiến trình.
- Các model đảm nhiệm tài khoản, phiên, nhật ký, phân quyền, văn phòng, danh mục, giấy phép, đề xuất, biến động, kiểm tra, tồn tại, khắc phục, metadata tệp, cảnh báo và nhật ký email. Tạo giấy phép từ biểu mẫu và Excel dùng chung createPermitRow. Nội dung tệp vẫn nằm trong Supabase Storage.
- Các truy vấn PostgreSQL dùng view permit_status_v, khóa hàng và khóa giao dịch, sequence, tính ngày theo giờ Việt Nam, tổng hợp nhiều bảng và báo cáo được giữ dưới dạng SQL có tham số qua Prisma. Các script khởi tạo PostgreSQL cục bộ, migration và sao lưu có vòng đời riêng.

## Bảo trì

Dùng prisma() cho truy vấn model độc lập và c.orm trong callback transaction. Trong một giao dịch, dùng chính client được truyền vào cho mọi thao tác, kể cả audit và tra cứu liên quan. Không gọi prisma() để mở kết nối khác giữa giao dịch.

Ưu tiên model có select giới hạn trường. Với SQL đặc thù, ưu tiên tagged template Prisma. Hàm Database.query trong src/lib/db.ts hỗ trợ mẫu SQL cũ với tham số $1, $2. Chỉ dùng mẫu do mã nguồn kiểm soát. Không nối dữ liệu người dùng vào câu lệnh. Hàm này không phân tích SQL tổng quát, tránh placeholder trong chuỗi literal và comment. Dữ liệu DATE trả dạng YYYY-MM-DD, TIMESTAMPTZ giữ thời điểm và BigInt trả chuỗi để tương thích JSON. Khi thêm cột DATE vào SQL cần kiểm tra ánh xạ ngày.

## Kiểm tra trước khi triển khai

1. npm run prisma:validate và npm run prisma:generate kiểm tra schema và sinh client. npm run build tự sinh lại client.
2. npm run check và npm run test:config kiểm tra kiểu, cấu hình, danh sách API và việc truy cập database qua Prisma.
3. Chạy lần lượt npm run test:roles và npm run test:real sau khi build. Cả hai sử dụng database tạm của cụm local, kiểm thử API và Chromium.
4. Khi thay đổi cấu trúc dữ liệu, tạo migration SQL mới trong db/migrations, kiểm tra trên cụm thử rồi đồng bộ schema Prisma. Không sửa migration đã áp dụng hoặc chạy reset trên Supabase. Chuyển sang Prisma không yêu cầu tạo lại bảng.
