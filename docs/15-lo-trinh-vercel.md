# 15. Lộ trình triển khai Giấy phép thi công lên Vercel

**Đích đề xuất** là một dự án Next.js trên Vercel, dùng Route Handlers cho API, PostgreSQL trên Neon, kho tệp riêng tư và lịch chạy tự động. Mốc đầu tiên là một bản thử có thể đăng nhập, tạo và xem lại một giấy phép mẫu khi máy Windows đã tắt.

## 1. Việc cần làm trước tiên

1. Lấy kho Git hoặc bản mã nguồn đúng phiên bản đang chạy từ đơn vị phát triển. Cần mã trang và thành phần Next.js, cấu hình build, mã NestJS và các script, SQL, tệp khóa phiên bản, bộ kiểm thử và mẫu biến môi trường đã bỏ bí mật. Kiểm tra phiên bản bằng cách đối chiếu chức năng và lịch sử phát hành.
2. Yêu cầu bộ phận CNTT xác nhận phạm vi truy cập, vùng lưu trữ được phép, chính sách sao lưu, quyền dùng dịch vụ bên ngoài và email. [Tài liệu 14](../../GiayPhep-Windows-x64/docs/14-thong-tin-can-cung-cap.md) hiện giới hạn xử lý dữ liệu thật trên máy chủ của Khu. Trong thời gian chờ, dùng dữ liệu giả, kho tệp thử và hộp thư thử. Nếu phải giữ dữ liệu tại chỗ, tiếp tục vận hành nội bộ và chỉ dùng Vercel cho bản mẫu tách biệt.
3. Xác nhận có cần đưa các bản ghi local lên hệ thống mới hay khởi tạo trống. Ghi lại số lượng hồ sơ, tệp, dung lượng, mốc thời gian chấp nhận mất dữ liệu và thời gian tối đa được gián đoạn. Chọn người có quyền quyết định chuyển hệ thống hoặc quay lại.

### Những gì đã kiểm tra trong bộ cài Windows

| Thành phần | Hiện trạng | Hệ quả |
|---|---|---|
| Giao diện | `app/frontend` có Next.js 15, `.next`, `server.js` và thư viện. Thiếu mã trang gốc | Chưa thể build lại dự án Next.js từ bộ cài này theo quy trình Git thông thường |
| API | `app/backend/dist` chứa NestJS đã biên dịch. Giao diện chuyển `/api/*` tới `127.0.0.1:3001` | Cần chuyển nghiệp vụ sang Next.js hoặc triển khai API riêng và đổi địa chỉ |
| Cơ sở dữ liệu | `data/pg/PG_VERSION` là 16. Có 9 migration trong `app/db/migrations` | Có thể giữ SQL, view, trigger và thư viện `pg` |
| Vận hành | `app/launcher.js` chọn cổng, khởi động PostgreSQL, API, web và sao lưu trên ổ đĩa | Thay từng nhiệm vụ bằng dịch vụ đám mây hoặc quy trình vận hành riêng |

Nếu không lấy được mã gốc, thực hiện một đợt đánh giá riêng. Dựng thử luồng đăng nhập và danh sách giấy phép trên dự án mới, đối chiếu với bản Windows, rồi ước lượng lại phần phải dựng lại. Giữ nguyên bộ cài để kiểm thử đối chiếu. Không đưa nguyên thư mục Windows lên Git hoặc Vercel.

## 2. Phương án và tiến độ

**Ưu tiên Next.js + PostgreSQL** khi muốn một dự án duy nhất. Giữ đường dẫn `/api/...`, chuyển từng nhóm sang [Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers) trong `app/api/**/route.ts`. Dùng Node.js runtime cho `pg`, Excel và PDF. Tách logic nghiệp vụ khỏi phần nhận và trả HTTP. Bỏ quy tắc chuyển tiếp về localhost trong cấu hình nguồn khi hoàn tất.

**Nếu ưu tiên có bản chạy sớm**, giữ NestJS thành dự án thứ hai. [Vercel hỗ trợ NestJS](https://vercel.com/docs/frameworks/backend/nestjs) qua điểm vào `src/main.ts`. Định tuyến `/api/*` từ giao diện tới API tương ứng từng môi trường, kiểm tra cookie, tên miền và quyền trực tiếp trên API. Vẫn cần xử lý tệp, tác vụ nền, kết nối và sao lưu. Phương án này giảm khối lượng chuyển 62 API nhưng phải quản lý hai dự án.

Ước lượng dưới đây dành cho phương án một dự án, một lập trình viên toàn thời gian, có mã nguồn build được, có người nghiệm thu và không đổi nghiệp vụ. Thời gian tìm mã, xin phê duyệt và khắc phục lỗi lớn chưa được tính.

| Mốc | Công việc | Điều kiện hoàn thành |
|---|---|---|
| Tuần 1 | Build sạch, tạo môi trường thử, chạy SQL, chuyển đăng nhập, quyền cơ bản và một luồng giấy phép | Tắt máy local vẫn đăng nhập được, tạo và đọc lại giấy phép mẫu qua HTTPS |
| Tuần 2–3 | Hoàn thành đợt API 1 và 2, kiểm tra phân quyền, giao dịch và nhật ký | Các vai trò xử lý đúng hồ sơ được giao, không duyệt trùng khi có hai thao tác cùng lúc |
| Tuần 4–5 | Đợt API 3, kho tệp, nhập Excel, xuất báo cáo, cảnh báo, email, sao lưu | Đối chiếu đủ 62 API, thử được tệp lớn, chạy lại tác vụ không gửi thư trùng |
| Tuần 6 | Kiểm thử hồi quy, tải, bảo mật, diễn tập chuyển dữ liệu và khôi phục | Có biên bản đối soát, thời gian chuyển thực đo và phương án quay lại đã thử |
| Tuần 7–9 | Chạy thử có giám sát 2–3 tuần với nhóm nhỏ, sau đó mở rộng cho 7 đơn vị nếu đạt | Nghiệm thu nghiệp vụ, xác nhận vận hành, có đầu mối hỗ trợ |

Theo dõi trong [bảng 62 API](15-danh-sach-api.csv). Mỗi dòng là một cặp phương thức và đường dẫn quan sát được từ 9 controller của bản Windows, có thêm tiền tố `/api` phía giao diện. Đợt 1 gồm 16 API tài khoản, quyền và quản trị cơ bản. Đợt 2 gồm 25 API danh mục, giấy phép, kiểm tra, tồn tại và dashboard. Đợt 3 gồm 21 API tệp, nhập xuất, cảnh báo và vận hành. Đối chiếu lại với mã gốc khi nhận bàn giao. Các đường dẫn mới cho Cron và cấp quyền tải tệp cần kiểm thử riêng.

## 3. Các bước triển khai kỹ thuật

### A. Tạo bản thử trên Vercel

1. Dùng kho Git riêng tư từ mã nguồn sạch. Loại trừ `data/`, `runtime/`, `node_modules/`, `.next/`, `dist/`, `.env*` có bí mật, nhật ký, tài khoản khởi tạo, bản sao lưu và tài liệu có mật khẩu. Kiểm tra cả lịch sử Git trước khi kết nối.
2. Chọn phiên bản Node.js tương thích, cài từ tệp khóa và chạy build cùng bộ kiểm thử trên bản tải mới. Kiểm tra đường dẫn phân biệt chữ hoa, chữ thường trên Linux. Lưu kết quả làm mốc so sánh.
3. Trong Vercel chọn **Add New → Project**, nhập kho Git, chọn Next.js. Đặt [Root Directory](https://vercel.com/docs/monorepos) ở thư mục chứa mã Next.js và `package.json` đã build thành công. Sau Giai đoạn 2, dùng thư mục gốc giayphep-web chứa package.json, next.config.ts và src/.
4. Tạo PostgreSQL qua [Vercel Marketplace](https://vercel.com/docs/postgres), đề xuất Neon. Chọn vùng chạy Functions gần cơ sở dữ liệu trong phạm vi được phê duyệt. Tách cơ sở dữ liệu, kho tệp, bí mật và địa chỉ gửi thư của Preview và Production. Kiểm tra lại phạm vi kết nối do tích hợp tự tạo.
5. Cấu hình [biến môi trường](https://vercel.com/docs/environment-variables), triển khai nhánh thử và kiểm tra `/api/health`, `/login`, `/api/auth/me`. Trang sức khỏe chỉ trả trạng thái tối thiểu. Kiểm tra cả URL do Vercel cấp và tên miền chính. [Standard Protection](https://vercel.com/docs/deployment-protection) mặc định loại trừ tên miền production. Nếu chỉ cho phép nội bộ, phải xác minh cơ chế giới hạn truy cập trên mọi địa chỉ trước khi dùng thật.

| Biến hoặc cấu hình | Cách dùng |
|---|---|
| `DATABASE_URL` | URL có pooling và TLS cho ứng dụng. Tái sử dụng pool nhỏ ở cấp module, đo số kết nối khi tăng tải. Không mặc định giữ 20 kết nối cho mỗi phiên bản hàm |
| `DIRECT_DATABASE_URL` | Tên đề xuất cho kết nối trực tiếp trong quy trình migration và phục hồi. Script cũ chỉ đọc `DATABASE_URL`, cần truyền URL trực tiếp vào biến đó riêng cho tiến trình migration |
| `JWT_SECRET`, `APP_URL`, `COOKIE_SECURE` | Khóa ngẫu nhiên mới riêng từng môi trường, tối thiểu 32 ký tự theo backend hiện tại. URL HTTPS đúng môi trường và cookie Secure, HttpOnly, SameSite |
| `CRON_SECRET` | Khóa riêng để xác thực yêu cầu chạy lịch |
| Kho tệp và email | Kết nối kho riêng tư, giữ thông tin xác thực trên máy chủ. Cấu hình SMTP hoặc API thư đã được duyệt. Tắt gửi ra ngoài ở môi trường thử |

Không đặt bí mật trong biến `NEXT_PUBLIC_*`. Chạy migration một lần có kiểm soát cho đúng môi trường. Không để mỗi bản Preview tự sửa cơ sở dữ liệu thật.

### B. Chuyển API và bảo toàn quyền

- Giữ định dạng dữ liệu, mã lỗi, kiểm tra đầu vào, phiên 8 giờ, thu hồi phiên, kiểm tra chống CSRF khi ghi và quyền theo Văn phòng ngay ở máy chủ. Không dùng bộ nhớ của một hàm để giới hạn đăng nhập. Dùng bộ đếm dùng chung hoặc quy tắc giới hạn truy cập phù hợp.
- Giữ giao dịch trên cùng kết nối, khóa phiên bản, ràng buộc duy nhất, nhật ký chỉ ghi thêm và kiểu ngày `YYYY-MM-DD`. Dùng `Asia/Ho_Chi_Minh` cho mốc nghiệp vụ. Kiểm thử sát 00 giờ Việt Nam.
- So sánh từng API với bản local bằng dữ liệu giả. Kiểm tra cả trường hợp được phép, bị từ chối và thay đổi dữ liệu sau yêu cầu. Các phản hồi riêng tư không được lưu vào bộ nhớ đệm dùng chung.

### C. Tệp, Excel và PDF

Ứng dụng hiện nhận tệp 20 MiB. [Vercel Functions](https://vercel.com/docs/functions/limitations) mặc định nhận 4,5 MB, có tùy chọn thử nghiệm 20 MiB cho Node.js. Phản hồi thông thường cũng giới hạn 4,5 MB, ngoại trừ phản hồi dạng luồng.

1. Dùng [Vercel Blob riêng tư](https://vercel.com/docs/vercel-blob/private-storage) hoặc kho tương đương. Máy chủ xác thực, kiểm tra quyền trên hồ sơ, cấp quyền [tải trực tiếp](https://vercel.com/docs/vercel-blob/client-upload) với giới hạn kích thước và loại tệp.
2. Đặt tệp mới ở vùng chờ. Máy chủ kiểm tra nội dung thực, kích thước, SHA-256 và quyền gắn tệp với hồ sơ trước khi ghi nhận hoàn tất. Dọn tệp lỗi và tệp bỏ dở. Khi tải xuống, kiểm tra quyền lần nữa rồi trả dạng luồng.
3. Áp dụng cho PDF, ảnh hiện trường và Excel nhập lớn. Với báo cáo lớn, trả dạng luồng hoặc tạo tệp riêng tư để tải sau. Thử tệp 5 MB, 20 MiB, quá giới hạn, sai định dạng, Excel 2.000 dòng và PDF có dấu tiếng Việt.

### D. Lịch chạy và giám sát

Thay `setInterval` và các lần chạy tự động khi khởi động bằng [Vercel Cron](https://vercel.com/docs/schedules/cron-jobs). Lịch dùng UTC và gọi GET trên production. Cấu hình đề xuất trong `vercel.json` sau khi đã có hai endpoint tương ứng.

```json
{
  "crons": [
    { "path": "/api/cron/alerts", "schedule": "0 * * * *" },
    { "path": "/api/cron/digest", "schedule": "*/5 0 * * *" }
  ]
}
```

- Làm mới cảnh báo mỗi giờ và sau thao tác liên quan. Lịch thư gọi mỗi 5 phút trong khung 07 giờ Việt Nam. Chỉ gửi lần đầu hoặc thử lại người nhận bị lỗi, tối đa 3 lần theo logic hiện tại. Dùng khóa trong PostgreSQL và trạng thái theo ngày, người nhận. Cảnh báo quản trị nếu hết khung giờ mà chưa hoàn tất. Nếu đổi giờ gửi, sửa cả lịch UTC.
- Xác minh [Bearer token từ CRON_SECRET](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs), từ chối khi thiếu hoặc sai. Thử gọi đồng thời và thử lỗi nhà cung cấp thư. Dùng dự án thử độc lập hoặc gọi thủ công có xác thực để kiểm tra lịch trước khi vận hành.
- [Hobby chỉ cho mỗi lịch chạy một lần mỗi ngày](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing). Dự trù Pro nếu dùng lịch trên. Tính riêng chi phí PostgreSQL, tệp, lưu lượng, email, sao lưu và bảo vệ truy cập.
- Thay phần đọc `BACKUP_DIR/status.json` bằng kết quả sao lưu và lần phục hồi thử gần nhất từ quy trình mới. Theo dõi lỗi HTTP, kết nối DB, thời gian xử lý báo cáo, lỗi cron và thư. Loại thông tin nhạy cảm khỏi log.

## 4. Dữ liệu, nghiệm thu và chuyển chính thức

| Trường hợp | Trình tự |
|---|---|
| Bắt đầu trống | Tạo DB trống, chạy migration 001–009 và các bản mới nếu có. Tạo quản trị viên, cấu hình đơn vị và nhập Excel theo [tài liệu 12](../../GiayPhep-Windows-x64/docs/12-nhap-du-lieu-ban-dau.md). Không tạo tài khoản mẫu trên production |
| Giữ dữ liệu local | Khi được phép, xuất bằng `pg_dump -Fc` lúc PostgreSQL local đang chạy. Xác định cổng thực tế vì launcher dò từ 54329. Dùng `pg_restore --no-owner --no-privileges --exit-on-error` vào DB trống qua kết nối trực tiếp. Kiểm tra quyền DB, `schema_migrations` rồi chỉ chạy bản còn thiếu. Không chạy trước 001–009 nếu bản dump đã chứa lược đồ |

Xem [hướng dẫn chuyển dữ liệu của Neon](https://neon.com/docs/import/migrate-from-postgres) và [khi nào dùng kết nối trực tiếp](https://neon.com/docs/connect/connection-pooling). Bản sao nguội thư mục `data/pg` của Windows không phù hợp để nhập trực tiếp vào dịch vụ PostgreSQL quản lý.

**Trước khi mở quyền ghi**

- [ ] Chốt quyền Phòng QLBT, danh sách đơn vị, truy cập từ bên ngoài và quy trình sao lưu theo [báo cáo sẵn sàng](../../GiayPhep-Windows-x64/docs/10-bao-cao-san-sang-trien-khai.md). Rà soát bảo mật, vô hiệu hóa tài khoản mẫu, đổi khóa và thu hồi các phiên cũ.
- [ ] Diễn tập trên đích tách biệt. Đối chiếu số bản ghi theo đơn vị và trạng thái, lịch sử, quyền, số giấy phép và đợt kiểm tra. Chuyển cả `data/files`, giữ `storage_key` hoặc lập bảng ánh xạ. Đối chiếu 100% SHA-256 với `permit_files` và `inspection_files`.
- [ ] Phục hồi thử **cả DB và tệp** từ bản sao lưu độc lập. Kiểm tra đăng nhập, xem hồ sơ, mở tệp, tải báo cáo. Ghi thời gian thực tế, sai lệch và người xác nhận.
- [ ] Thử tạo → xác nhận → gia hạn → kiểm tra → khắc phục → xác nhận. Kiểm tra truy cập chéo Văn phòng, mốc cảnh báo 15/7/3 ngày, quá hạn, email, điện thoại và trình duyệt thật. Đánh giá lại [bộ kiểm thử cũ](../../GiayPhep-Windows-x64/docs/09-bao-cao-kiem-thu.md) trên môi trường mới.

**Ngày chuyển** — Thông báo bảo trì, khóa ghi và dừng lịch cũ, giữ PostgreSQL chạy để xuất lần cuối. Chuyển DB và tệp, đối soát lại, cấu hình tên miền và HTTPS, thử quyền truy cập rồi mới mở ghi ở một hệ thống duy nhất. Bật lịch chính thức, theo dõi sát 24–48 giờ và giữ bản cũ ở chế độ chỉ đọc.

**Quay lại khi có sự cố** — Nếu sai quyền, thiếu hồ sơ, lệch SHA-256 hoặc không thực hiện được nghiệp vụ chính, dừng ghi và dừng lịch mới. Trước khi có giao dịch mới, có thể chuyển về bản cũ sau khi kiểm tra. Nếu đã có dữ liệu phát sinh, lưu bản chụp, đối soát và chuyển phần thay đổi về hệ thống đích trước khi mở lại. Khôi phục phiên bản ứng dụng trên Vercel không tự hoàn tác DB hoặc tệp.
