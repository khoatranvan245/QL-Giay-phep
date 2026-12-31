# Giai đoạn 3 · Tài khoản và phân quyền

## Đăng nhập lần đầu

1. Tại `D:\qldb\giayphep-web`, chạy `npm run dev` rồi vào [trang đăng nhập](http://127.0.0.1:3100/login). Đăng xuất nếu đang dùng tài khoản khác.
2. Mở `data\phase2\tai-khoan-don-vi.txt` trên máy này. Chọn dòng `admin` để thử chức năng quản trị. Nhập tên đăng nhập và mật khẩu ở cột cuối.
3. Điền lại mật khẩu tạm ở ô **Mật khẩu hiện tại**. Đặt mật khẩu khác có chữ Latin và số, dài 10–72 ký tự, tối đa 72 byte. Nhập lại rồi nhấn **Lưu mật khẩu**. Nếu cần đổi lần nữa, chọn biểu tượng chìa khóa ở thanh trên.
4. Đăng xuất rồi thử `qltcgt` và `vp1` để so sánh phạm vi tạo giấy phép. Mỗi tài khoản mới phải đổi mật khẩu riêng.

Mật khẩu tạm được tạo ngẫu nhiên một lần. Khởi động lại giữ nguyên mật khẩu và phân công đã thay đổi. Tệp trên chỉ chứa giá trị ban đầu và không cập nhật sau khi đổi. Giữ tệp riêng trên máy, không đưa vào Git hoặc Vercel. Tài khoản `demo.gp` từ Giai đoạn 2 vẫn dùng tệp `data\phase2\tai-khoan.txt` riêng.

## Phạm vi hiện có

| Tên đăng nhập | Vai trò | Có thể thử |
|---|---|---|
| `admin` | Quản trị | Quản lý tài khoản, gán vai trò và địa bàn, quản lý Văn phòng, xem ma trận quyền, nhật ký và giấy phép. Không tạo giấy phép |
| `qltcgt` | Phòng QL,TCGT | Tạo giấy phép mẫu cho Văn phòng đang hoạt động, tự xác nhận khi tạo. Quản lý Văn phòng, xem ma trận và nhật ký |
| `qlbt` | Phòng QLBT | Tra cứu giấy phép mẫu và xem ma trận quyền |
| `vp1` đến `vp4` | Văn phòng | Tạo giấy phép chờ xác nhận cho Văn phòng được gán, ban đầu lần lượt là III.1 đến III.4 |

Cả bốn vai trò có quyền xem giấy phép mẫu trên toàn khu. Phạm vi của Văn phòng giới hạn nơi tạo hồ sơ. Máy chủ kiểm tra quyền và địa bàn cả khi gọi API trực tiếp. Phòng QL,TCGT có thể xác nhận hồ sơ và duyệt đề xuất từ [Giai đoạn 4](18-giay-phep-va-danh-muc.md).

- **Người dùng** cho phép tạo, tìm, chỉnh sửa, ngừng hoạt động, mở khóa và đặt lại mật khẩu. Khi tạo tài khoản Văn phòng phải chọn ít nhất một địa bàn hoạt động. Quản trị viên không thể tự ngừng hoạt động hoặc tự hạ quyền. Sau khi đặt lại mật khẩu, người dùng phải đổi ngay khi đăng nhập.
- **Văn phòng** cho phép thêm, sửa tên và ngừng hoạt động. Cần chuyển hết phân công sang địa bàn khác trước khi ngừng một Văn phòng.
- **Ma trận phân quyền** hiển thị 17 quyền của 4 vai trò lấy từ PostgreSQL. Muốn đổi vai trò của một người, vào **Người dùng**. [Ma trận gốc](02-phan-quyen-api.md) bao gồm cả quyền dành cho chức năng chưa chuyển.
- **Nhật ký hệ thống** cho phép lọc theo đối tượng và xem chi tiết thay đổi. Phiên đăng nhập có thời hạn 8 giờ. Đổi hoặc đặt lại mật khẩu, thay vai trò, đổi địa bàn hay ngừng tài khoản sẽ thu hồi các phiên cũ. Nhập sai 5 lần liên tiếp sẽ tạm khóa 15 phút. Quản trị viên có thể mở khóa sớm.

## Kiểm tra trên máy phát triển

Dùng PowerShell 7, Node.js 24.18.0 và PostgreSQL 18 như trong [hướng dẫn chạy thử](16-chay-thu-nextjs.md). Chạy kiểm thử trong terminal thứ hai khi ứng dụng đang mở. Bộ test-roles cần bản build production riêng.

```powershell
npm test
npm run test:roles
```

- `test` dùng `demo.gp` với mật khẩu ban đầu và hai giấy phép mẫu trên cơ sở dữ liệu cục bộ.
- `test:roles` tạo cơ sở dữ liệu tạm `gp_roles_test_*` trên cụm cổng 55432, chạy 9 migration, nạp mẫu hai lần và chạy một bản web riêng trên cổng 3199. Kiểm thử thay mật khẩu, phân công, quyền từng vai trò, khóa và mở khóa, thu hồi phiên, nhật ký, giao diện quản trị và Văn phòng. Cơ sở dữ liệu tạm được dọn sau khi chạy. Cần Chromium của Playwright hoặc đặt `CHROME_PATH` đến tệp chạy trình duyệt.
- [Danh sách theo dõi](15-danh-sach-api.csv) ghi nhận 16 API đợt 1 cùng 15 API giấy phép và danh mục từ Giai đoạn 4. Cột “Đã thử mẫu” phản ánh kiểm thử cục bộ. Việc đối chiếu toàn bộ nghiệp vụ với bản Windows và nghiệm thu với đơn vị sử dụng vẫn còn ở phía trước.

## Trước khi triển khai

Bản này chạy cục bộ với dữ liệu mẫu. Cần hoàn thiện các nghiệp vụ còn lại, tách cấu hình và dữ liệu thử, kiểm tra giới hạn tần suất đăng nhập trên môi trường dùng chung, rà soát quyền và thử trên PostgreSQL đích trước khi đưa lên Vercel.
