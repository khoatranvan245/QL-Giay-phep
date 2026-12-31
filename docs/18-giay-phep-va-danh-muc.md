# Giai đoạn 4 · Giấy phép và danh mục

Ứng dụng chạy tại [127.0.0.1:3100](http://127.0.0.1:3100/login) trên máy Windows. Chỉ dùng dữ liệu giả. Xem [hướng dẫn đăng nhập](17-phan-quyen-va-tai-khoan.md) nếu chưa đổi mật khẩu tạm. Dùng hai cửa sổ trình duyệt với hai hồ sơ người dùng riêng hoặc đăng xuất khi đổi tài khoản.

## Thử một hồ sơ từ đầu đến cuối

1. Dùng `qltcgt` hoặc `admin` chọn mục tương ứng trong nhóm **Danh mục**. Thêm tuyến đường, cơ quan cấp, đơn vị thi công và địa bàn nếu cần. Để thử với `vp1`, chọn địa bàn thuộc Văn phòng III.1 hoặc để trống địa bàn khi tạo giấy phép.
2. Dùng `vp1` chọn **Giấy phép thi công → Thêm giấy phép**. Nhập số chưa dùng, ngày cấp, loại giấy phép, cơ quan, đơn vị, tuyến, tên công trình, khoảng thời gian và lý trình. Nhập lý trình theo dạng `Km12+300`. Chọn Văn phòng được giao. Lưu và mở lại hồ sơ để thử **Sửa**.
3. Dùng `qltcgt` vào **Giấy phép thi công → Tìm kiếm và bộ lọc → Chỉ giấy phép chờ xác nhận**. Mở số giấy phép, kiểm tra hồ sơ và xác nhận. Các trường gốc được khóa. Hồ sơ do chính `qltcgt` nhập sẽ được xác nhận ngay khi lưu.
4. Dùng `vp1` mở lại hồ sơ, chọn **Đề xuất gia hạn, tạm dừng, thu hồi…** rồi chọn gia hạn. Nhập hạn mới sau hạn hiệu lực và lý do. Mỗi hồ sơ chỉ có một đề xuất chờ xử lý cho mỗi loại.
5. Dùng `qltcgt` vào **Đề xuất của Văn phòng**, chọn hồ sơ và kiểm tra đúng loại, ngày, lý do. Chọn **Duyệt** và nhập số văn bản gia hạn hoặc **Từ chối** rồi ghi lý do. Mở lại chi tiết để đối chiếu thời hạn gốc, hạn hiệu lực, lịch sử biến động và lịch sử hồ sơ.

## Quy tắc và phạm vi

- Cả bốn vai trò có thể đọc giấy phép và lịch sử trong chi tiết hồ sơ toàn khu, kể cả thông tin đề xuất. Danh sách **Đề xuất của Văn phòng** riêng của Văn phòng chỉ hiện địa bàn được phân công. Văn phòng chỉ ghi hồ sơ thuộc phạm vi của mình. Cần xác nhận phạm vi đọc trước khi triển khai cho dữ liệu thật.
- `admin` và `qltcgt` quản lý cả bốn danh mục. Văn phòng được bổ sung đơn vị thi công. Mục ngừng hoạt động vẫn hiển thị trên hồ sơ cũ. Nếu danh mục có nhiều lựa chọn, người lập phải chọn cụ thể. API danh mục trả tối đa 1.000 mục mỗi truy vấn.
- Được cập nhật nội dung thi công, địa bàn, Văn phòng và tiến độ sau xác nhận. Tiến độ là số nguyên 0–100%. Sửa hồ sơ bằng PATCH cần `version` từ lần đọc gần nhất. Nếu có xung đột, mở lại hồ sơ và đối chiếu trước khi lưu.
- **Ghi biến động** dành cho `qltcgt`. Gia hạn cần số văn bản. Điều chỉnh cần nội dung. Chỉ tiếp tục khi đang tạm dừng. Thu hồi và chấm dứt cần số văn bản hoặc lý do. Hoàn thành, thu hồi và chấm dứt kết thúc chuỗi biến động.
- **Hủy do nhập nhầm** cần lý do, chỉ thực hiện khi chưa có đợt kiểm tra. Hủy giữ lịch sử, từ chối các đề xuất đang chờ, loại hồ sơ khỏi thống kê và cho phép dùng lại số trong cùng cơ quan cấp. Chọn trạng thái **Đã hủy** để tra cứu.
- Các thẻ thống kê hiển thị số chung toàn khu, không bao gồm hồ sơ hủy. Bộ lọc dùng hạn hiệu lực và đoạn lý trình giao nhau. Trạng thái tính theo ngày Việt Nam trong PostgreSQL.

## Kiểm tra kỹ thuật

Chạy từ thư mục dự án sau khi build theo [hướng dẫn cục bộ](16-chay-thu-nextjs.md).

```powershell
npm test
npm run test:roles
```

Bộ `test` dùng hai hồ sơ mẫu cũ. Bộ `test:roles` chạy cả `tests/permits.mjs` trên cơ sở dữ liệu tạm. Các ca thử gồm hai lần duyệt đồng thời, từ chối sửa phiên bản cũ, kiểm tra quyền theo Văn phòng, kiểm tra lịch sử và chặn hủy khi đã có đợt kiểm tra. Chromium chạy lại quy trình hai vai trò bằng giao diện.

Đến hết Giai đoạn 4 có 31/62 API. Xem [Giai đoạn 5](19-kiem-tra-canh-bao-bao-cao.md) và [danh sách API hiện tại](15-danh-sach-api.csv).
