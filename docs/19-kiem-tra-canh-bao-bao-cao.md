# Giai đoạn 5 · Kiểm tra, cảnh báo và báo cáo

Chạy `npm run dev`, đăng nhập tại [127.0.0.1:3100](http://127.0.0.1:3100/login). Dùng tài khoản `qltcgt` để thử các luồng nghiệp vụ, `admin` để cấu hình mốc và xem tình trạng hệ thống. Chỉ sử dụng dữ liệu mẫu. Trên màn hình nhỏ, bấm **☰ Menu** để mở thanh điều hướng.

## Thử một đợt kiểm tra

1. Mở **Giấy phép**, chọn hồ sơ chưa hủy và nhấn **Lập đợt kiểm tra**. Hoặc mở [Kiểm tra](http://127.0.0.1:3100/inspections), chọn lập đợt mới rồi tìm giấy phép. Có thể dùng `qlbt`, `qltcgt` hoặc Văn phòng được giao.
2. Chọn ngày, người thực hiện, địa điểm, lý trình (ví dụ `Km12+300`) và kết quả. Chọn kế hoạch để ghi nhận đợt chưa kiểm tra. Khi kiểm tra xong chọn **Đánh dấu đã kiểm tra**.
3. Thêm tồn tại, yêu cầu và hạn khắc phục. Tải ảnh hiện trường hoặc biên bản trên trang chi tiết. Tệp của giấy phép được quản lý riêng trong chi tiết giấy phép.
4. Mở [Tồn tại](http://127.0.0.1:3100/findings), chọn đợt kiểm tra. Bắt đầu khắc phục, báo kết quả và chờ `qltcgt` xác nhận hoặc yêu cầu làm lại. Đợt kiểm tra chỉ hoàn thành khi tất cả tồn tại đã hoàn thành.
5. Theo cách đọc dữ liệu của bản Windows, danh sách và chi tiết kiểm tra, cảnh báo, tệp đính kèm được chia sẻ cho người có quyền đọc tương ứng. Thao tác ghi của Văn phòng bị giới hạn theo phân công. Báo cáo và tổng quan của Văn phòng chỉ tính phạm vi được giao. Cần duyệt lại phạm vi đọc trước khi dùng dữ liệu thật.

## Theo dõi thời hạn

- Xem [Tổng quan](http://127.0.0.1:3100/dashboard) để xem thống kê và biểu đồ. [Cảnh báo](http://127.0.0.1:3100/alerts) chia hồ sơ sắp hết hạn và đã hết hạn. Cán bộ có quyền xử lý có thể ghi nhận đôn đốc, phản hồi và đóng.
- Mặc định dùng các mốc 15, 7 và 3 ngày. Cho phép từ 1 đến 6 mốc nguyên khác nhau trong khoảng 1–365 ngày. Mốc tính theo ngày Việt Nam. Cảnh báo được tính lại khi mở danh sách và theo lịch 5 phút khi chạy ứng dụng bằng công cụ cục bộ. Lịch dừng khi tắt máy hoặc dừng ứng dụng.
- Trang [Hệ thống](http://127.0.0.1:3100/system) đọc trạng thái sao lưu khi có tệp `status.json` của dịch vụ sao lưu tại `BACKUP_DIR`. Trang này không tạo bản sao lưu. Chưa có lịch sao lưu độc lập trong dự án.
- Email mặc định tắt. Nút gửi thử yêu cầu cấu hình SMTP và `GP_EMAIL_ENABLED=true`. Gửi theo lịch còn cần `GP_DIGEST_ENABLED=true`. Giờ mặc định là 07 giờ Việt Nam, tối đa 3 lần thử trong ngày. Có kiểm tra nhật ký gửi thành công theo người nhận. Chưa kiểm thử chuyển thư qua máy chủ SMTP thực tế. Không bật các biến trên cho dữ liệu mẫu có địa chỉ người nhận thật.

## Excel, PDF và tệp

- [Nhập danh mục](http://127.0.0.1:3100/catalogs/import) dành cho quản trị và Phòng QL,TCGT. Tải mẫu, giữ nguyên tên trang và tiêu đề. Tối đa 2.000 dòng mỗi danh mục. Dùng mã Văn phòng đã khai báo.
- [Nhập giấy phép](http://127.0.0.1:3100/permits/import) dùng tệp XLSX theo mẫu với tối đa 2.000 dòng. Chọn mã trong trang danh mục, nhập ngày dạng dd/mm/yyyy, kiểm tra trước khi nhập. Có thể tải báo cáo lỗi. Nếu có dòng lỗi, toàn bộ lần nhập bị từ chối. Văn phòng chỉ nhập cho đơn vị được giao. Cần rà soát cảnh báo trùng lý trình và đơn vị mới trước khi ghi.
- [Báo cáo](http://127.0.0.1:3100/reports) có 5 loại gồm tổng hợp, giấy phép, hạn giấy phép, kiểm tra và tồn tại. Xuất Excel hoặc PDF. Truy vấn chi tiết giới hạn 20.000 dòng, nên thu hẹp khoảng thời gian khi gần mức này.
- Tệp đính kèm hỗ trợ PDF, JPEG, PNG và WebP, tối đa 20 MiB, riêng ảnh hiện trường chỉ nhận định dạng ảnh. Thư mục mặc định `storage/` nằm ngoài `public/`. Cần sao lưu cả tệp và PostgreSQL cùng thời điểm. Tệp Excel được giới hạn 20 MiB và kiểm tra kích thước khai báo trước khi giải nén.

## Phát triển và kiểm tra

Xem [giao diện Windows đã phục hồi](20-khoi-phuc-giao-dien.md). Phần xử lý nghiệp vụ nằm trong `src/services/operations` và các Route Handler trong `src/app/api`.

Chạy `npm test` ở terminal thứ hai khi web đang mở. Để kiểm thử phân quyền, dừng web bằng Ctrl+C, giữ PostgreSQL chạy và dùng hai lệnh sau.

```powershell
npm run build
npm run test:roles
```

Bộ `test:roles` chạy `tests/operations.mjs` với cơ sở dữ liệu và thư mục tệp tạm. Các ca thử gồm phân quyền, chuyển trạng thái, tệp sai định dạng, tải lại tệp, nhập đúng và sai địa bàn, nhập trùng, xuất cả 5 báo cáo, mở các trang trên Chromium và lập đợt kiểm tra ở chiều rộng 390 px.

[Danh sách API](15-danh-sach-api.csv) theo dõi sự hiện diện của phương thức và đường dẫn cùng các ca thử mẫu. Trước khi đưa lên Vercel cần tách chế độ dữ liệu mẫu, chuyển tệp sang kho riêng tư bền vững, thay bộ hẹn giờ bằng lịch ngoài tiến trình, kiểm tra tải lên, quyền truy cập, sao lưu và phục hồi trên môi trường đích.
