# Giai đoạn 4.5 · Khôi phục giao diện Windows

Chạy `npm run dev` nếu ứng dụng đang tắt. Truy cập [Đăng nhập](http://127.0.0.1:3100/login) và dùng [tài khoản mẫu](17-phan-quyen-va-tai-khoan.md). Nếu trình duyệt còn mở trang cũ, bấm Ctrl + F5.

## Điều hướng

- [Tổng quan](http://127.0.0.1:3100/dashboard) hiển thị các thẻ thống kê, cảnh báo và biểu đồ. Bấm vào thẻ để xem danh sách tương ứng.
- [Giấy phép thi công](http://127.0.0.1:3100/permits) có bộ lọc và danh sách. Bấm số giấy phép để mở trang chi tiết. Tạo mới và chỉnh sửa có trang riêng.
- Thanh bên hiển thị các chức năng theo quyền. Trên điện thoại, bấm **☰ Menu**. Có thể cuộn ngang trong bảng nhiều cột.
- Liên kết cũ `/overview` chuyển đến `/dashboard`. Liên kết `/dashboard?permitId=…` với mã UUID chuyển đến trang chi tiết. Các bộ lọc cũ được hỗ trợ chuyển đến `/permits`. Liên kết `/catalogs?type=routes` chuyển đến `/catalogs/routes`.

## Phạm vi phục dựng

Đã dùng lại các mô-đun của bản Windows trong `../giayphep-archive-phase5/recovered/frontend` cho 21 màn hình sau đăng nhập và trang đăng nhập. Mã nguồn TSX ban đầu không có trong bộ cài. Nhiều tên biến trong mã phục dựng vẫn ở dạng rút gọn.

- Chỉnh giao diện trong `src/components/windows`, thanh điều hướng trong `Shell.tsx` và CSS trong `src/app/globals.css`. Các trang ở `src/app` kiểm tra phiên và quyền trên máy chủ. Biểu mẫu gửi phiên bản hồ sơ để tránh ghi đè thay đổi của người khác.
- Giữ chức năng giai đoạn 5 và cơ sở dữ liệu PostgreSQL cục bộ. Ứng dụng đang hiển thị cảnh báo dữ liệu mẫu. Chưa dùng cho công việc chính thức.
- Công cụ chuyển đổi và bản sao mã cũ nằm trong `../giayphep-archive-phase5/`. PostgreSQL được lưu riêng.

## Kiểm chứng

Chạy [hai bộ kiểm thử](../README.md#kiểm-thử). Bộ thứ hai tạo cơ sở dữ liệu thử riêng. Các luồng trên Chromium gồm quản lý tài khoản, đổi mật khẩu, tạo và sửa giấy phép, xác nhận, đề xuất, duyệt gia hạn và lập đợt kiểm tra trên điện thoại.

Để so sánh ảnh, giữ web mẫu chạy ở cổng 3100 và chạy `node tests/compare-ui.mjs` tại thư mục dự án. Cần Chromium của Playwright, tài khoản mẫu `demo.gp` và thư mục `../GiayPhep-Windows-x64/app/frontend`. Công cụ mở giao diện Windows ở cổng 3298 trong lúc đo, dùng API đọc của web mẫu và lưu ảnh mới ở `data/phase2` với tiền tố `windows-` và `web-`.

Ảnh đối chiếu trước đây nằm trong `../giayphep-archive-phase5/data/phase2/`. Số điểm ảnh khác nhau trong vùng nhìn của Chromium ở lần đối chiếu cục bộ, cùng dữ liệu mẫu và chiều cao 860 px

| Màn hình | Rộng 1360 px | Rộng 390 px |
|---|---:|---:|
| Đăng nhập | 0 | 0 |
| Tổng quan | 1.827 | 1.202 |
| Giấy phép thi công | 1.827 | 30.165 |

Các con số chỉ áp dụng cho ba màn hình ở trạng thái đã chụp. Bản web có CSS bổ sung cho bảng chi tiết và biểu mẫu trên màn hình nhỏ.
