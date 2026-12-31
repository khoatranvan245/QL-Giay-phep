# Giai đoạn 1 · Nghiệp vụ quan sát từ bản Windows

Phạm vi phân tích gồm mã biên dịch 0.2.0, 9 migration và danh sách tuyến. Những quy tắc dưới đây mô tả hành vi ứng dụng, không thay cho quy chế của đơn vị. Chưa truy cập dữ liệu người dùng. Xem [ma trận 17 quyền và 62 API](02-phan-quyen-api.md).

## 1. Ai làm gì

| Vai trò | Công việc cần bảo toàn |
|---|---|
| Quản trị | Quản lý tài khoản, danh mục, cấu hình và xem nhật ký. Quyền mặc định không bao gồm ghi hoặc xác nhận giấy phép |
| Phòng QL,TCGT | Nhập, xác nhận, ghi biến động, duyệt đề xuất, kiểm tra và xác nhận khắc phục |
| Phòng QLBT | Xem hồ sơ, báo cáo, lập đợt kiểm tra và ghi nhận kết quả. Việc xác nhận khắc phục thuộc Phòng QL,TCGT |
| Văn phòng | Nhập thủ công hoặc Excel, xử lý cảnh báo, đề xuất và kiểm tra trong phạm vi được giao. Có thể thêm đơn vị thi công, sửa danh mục cần quyền quản lý |

Migration 009 bỏ vai trò Lãnh đạo, thêm Phòng QLBT. Bốn Văn phòng dùng cùng mã vai trò, văn phòng phụ trách được gán qua bảng quan hệ. Nhiều danh sách và chi tiết cho phép xem chung giữa đơn vị. Lệnh ghi tương ứng kiểm tra Văn phòng phụ trách. Danh sách đề xuất và thư tổng hợp có lọc theo phạm vi. Phải kiểm thử riêng quyền xem tệp, xem chi tiết, ghi, xuất báo cáo và gửi thư. Xác nhận lại phạm vi xem chung trước khi đưa ra Internet.

**Phiên đăng nhập.** [Bộ kiểm tra phiên](../recovered/backend/src/auth/auth.guard.ts) kiểm tra token, phiên chưa thu hồi, thời hạn, tình trạng tài khoản, phiên bản token và quyền hiện hành. Phiên kéo dài 8 giờ. Mật khẩu yêu cầu 10–72 ký tự, có chữ Latin và số. Ngưỡng khóa hiện tại là 5 lần sai, thời gian khóa 15 phút. Giữ yêu cầu đổi mật khẩu lần đầu và cơ chế chống giả mạo yêu cầu ghi. Thay bộ đếm đăng nhập trong bộ nhớ bằng cơ chế dùng chung khi chạy nhiều phiên bản máy chủ.

## 2. Vòng đời giấy phép

Nguồn đối chiếu gồm [xử lý giấy phép](../recovered/backend/src/permits/permits.controller.ts) và [view trạng thái sau migration 009](../db/migrations/009_phase6.sql).

1. Kiểm tra Km đầu ≤ Km cuối và ngày bắt đầu ≤ ngày kết thúc. Km lưu bằng mét, ví dụ `Km12+3` được diễn giải thành 12.300 m. Số giấy phép được bỏ khoảng trắng hai đầu và so sánh không phân biệt hoa thường trong cùng cơ quan cấp. Chỉ bản chưa hủy chiếm số.
2. Người có `permit.confirm` tạo hồ sơ đã xác nhận. Hồ sơ do Văn phòng nhập chờ Phòng xác nhận. Sau khi xác nhận, khóa thông tin gốc gồm số, ngày cấp, bên cấp, đơn vị thi công, tên công việc, tuyến, Km, thời hạn và điều kiện. Ghi biến động để lưu lịch sử.
3. Đề xuất cần giấy phép đã xác nhận, còn được phép biến động và có lý do. Mỗi loại chỉ có một đề xuất đang chờ cho mỗi giấy phép. Duyệt hoặc từ chối phải kiểm tra trạng thái chờ để tránh xử lý hai lần.
4. Gia hạn cần số văn bản và ngày mới sau hạn hiệu lực hiện tại. Hạn hiệu lực bằng giá trị lớn nhất giữa ngày kết thúc gốc và các lần gia hạn. Chỉ tiếp tục sau khi tạm dừng. Hoàn thành, thu hồi, chấm dứt là các trạng thái kết thúc.
5. Hủy do nhập nhầm cần lý do và chưa có đợt kiểm tra. Giữ hồ sơ, đánh dấu hủy và từ chối đề xuất còn chờ. Trạng thái hủy được ưu tiên khi tính trạng thái.
6. Nhập giấy phép từ Excel cho phép tối đa 2.000 dòng dữ liệu mỗi lần. Giữ luồng mẫu → xem trước → báo lỗi → ghi vào cơ sở dữ liệu. Thử cả trùng trong tệp, trùng dữ liệu hiện có và nhập sai địa bàn.

## 3. Kiểm tra và khắc phục

[Đợt kiểm tra](../recovered/backend/src/inspections/inspections.controller.ts) có thể chuyển thủ công từ chưa kiểm tra sang đã kiểm tra. Khi có tồn tại, trạng thái đợt phụ thuộc vào kết quả xử lý các tồn tại.

- Tồn tại cần khắc phục có thể chuyển sang đang khắc phục. Khi qua hạn, tác vụ cảnh báo chuyển các mục còn cần hoặc đang khắc phục sang chưa khắc phục.
- Báo kết quả từ một trong ba trạng thái trên chuyển sang đã khắc phục, chờ xác nhận. Không cho báo lặp trong lúc chờ.
- Chấp nhận chuyển sang hoàn thành. Từ chối trả về đang khắc phục. Nếu mọi mục đã hoàn thành thì đợt kiểm tra hoàn thành. Nếu có mục quá hạn chưa khắc phục thì ưu tiên trạng thái này.

## 4. Tệp, lịch chạy và dữ liệu

- [Tệp](../recovered/backend/src/common/files.service.ts) tối đa 20 MiB, gồm PDF, JPEG, PNG, WebP. Giữ kiểm tra chữ ký tệp, mã SHA-256 và liên kết với giấy phép hoặc đợt kiểm tra. Excel dùng luồng nhập riêng. Khi thay kho lưu trữ, đối chiếu cả dữ liệu và tệp.
- [Cảnh báo](../recovered/backend/src/alerts/alerts.service.ts) dùng ngày Việt Nam. Mốc gồm 1–6 số nguyên khác nhau từ 1 đến 365. Với 15/7/3 ngày, còn 6 ngày thì chọn mốc 7, còn 2 ngày chọn mốc 3, ngày cuối vẫn thuộc diện sắp hết hạn. Quá hạn khi số ngày còn lại âm. Tự đóng mốc hết hiệu lực và có thể mở lại mốc đã tự đóng.
- [Thư tổng hợp](../recovered/backend/src/notifications/notifications.service.ts) mặc định từ 07 giờ Việt Nam. Tác vụ kiểm tra mỗi 5 phút, tối đa 3 lần thử trong ngày. Cần chống gửi trùng từng người nhận khi thay lịch. Bản local còn đọc trạng thái sao lưu từ đĩa.
- SQL tạo 25 bảng qua migration. Bảng theo dõi `schema_migrations` do script riêng quản lý. Ở giai đoạn sau cần kiểm tra chạy mới trên cơ sở dữ liệu trống và chạy lại không trùng.

## 5. Các ca bắt buộc đối chiếu trước khi thay bản local

| Ca thử với dữ liệu giả | Kết quả cần kiểm tra |
|---|---|
| Văn phòng A mở hồ sơ B rồi thử sửa | Ghi nhận phạm vi đọc thực tế, từ chối thao tác ghi sai văn phòng |
| Hai người cùng chỉnh sửa hoặc phê duyệt | Chỉ giao dịch hợp lệ được ghi. Bản cũ cho phép thiếu trường version ở một số lệnh cập nhật, cần thống nhất cách xử lý và kiểm tra đồng thời ở PostgreSQL |
| Gia hạn sát nửa đêm Việt Nam | Giữ ngày gốc, tính lại hạn và mốc cảnh báo theo ngày nghiệp vụ |
| Hủy hồ sơ đã có kiểm tra | Từ chối, bảo toàn lịch sử |
| Hai tồn tại có hạn khác nhau | Trạng thái đợt được tính lại sau báo cáo, xác nhận và từ chối |
| Tệp quá giới hạn và tệp sai nội dung | Từ chối, không tạo liên kết tệp lỗi |
| Thiếu kết nối email, chạy lịch hai lần | Có log và khôi phục được, không nhân đôi thư thành công |
| Khôi phục bản sao lưu | Đủ số lượng hồ sơ, nhật ký và mã kiểm tra tệp |

Bộ kiểm tra hiện tại chỉ thử một phần quy tắc độc lập. Các ca tích hợp trong bảng vẫn cần chạy với PostgreSQL thử nghiệm và trình duyệt.

