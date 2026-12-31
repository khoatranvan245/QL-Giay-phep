# Phân quyền và hợp đồng API

Các quyền mặc định được tổng hợp từ migration 003, 005 và 009. Hệ thống đang chạy có thể đã thay đổi dữ liệu phân quyền. Mỗi lần gọi còn phải qua kiểm tra phiên, trạng thái hồ sơ và phạm vi đơn vị tương ứng.

| Quyền | Chức năng | Quản trị | QL,TCGT | QLBT | Văn phòng |
|---|---|:---:|:---:|:---:|:---:|
| `user.manage` | Quản lý tài khoản và phân quyền | ✓ | — | — | — |
| `role.view` | Xem ma trận phân quyền | ✓ | ✓ | ✓ | — |
| `system.config` | Cấu hình hệ thống | ✓ | — | — | — |
| `system.backup` | Sao lưu và phục hồi | ✓ | — | — | — |
| `audit.view` | Xem nhật ký hệ thống | ✓ | ✓ | — | — |
| `catalog.read` | Xem danh mục | ✓ | ✓ | ✓ | ✓ |
| `catalog.manage` | Quản lý danh mục | ✓ | ✓ | — | — |
| `permit.read` | Xem giấy phép | ✓ | ✓ | ✓ | ✓ |
| `permit.write` | Tạo, sửa giấy phép | — | ✓ | — | ✓ |
| `permit.confirm` | Xác nhận, gia hạn, thu hồi giấy phép | — | ✓ | — | — |
| `permit.import` | Nhập giấy phép từ Excel | — | ✓ | — | ✓ |
| `alert.read` | Xem cảnh báo | ✓ | ✓ | ✓ | ✓ |
| `alert.handle` | Xử lý cảnh báo | — | ✓ | — | ✓ |
| `inspection.read` | Xem kiểm tra hiện trường | ✓ | ✓ | ✓ | ✓ |
| `inspection.write` | Lập kế hoạch, nhập kết quả kiểm tra | — | ✓ | ✓ | ✓ |
| `inspection.verify` | Xác nhận hoàn thành xử lý tồn tại | — | ✓ | — | — |
| `report.view` | Xem báo cáo, dashboard | ✓ | ✓ | ✓ | ✓ |

## API theo đường dẫn của giao diện

Đường dẫn có tiền tố `/api`. Hai API công khai là đăng nhập và kiểm tra trạng thái dịch vụ. Với tài khoản phải đổi mật khẩu, chỉ ba chức năng xem phiên, đăng xuất và đổi mật khẩu được phép tiếp tục sau xác thực. Cột cuối mở mã xử lý trong Next.js. [Chi tiết tham số](api.json).

| Phương thức | Đường dẫn | Điều kiện truy cập | Xử lý |
|---|---|---|---|
| GET | `/api/alerts/settings` | alert.read | [route.js](<../src/app/api/alerts/settings/route.js>) |
| PATCH | `/api/alerts/settings` | system.config | [route.js](<../src/app/api/alerts/settings/route.js>) |
| POST | `/api/alerts/refresh` | alert.handle | [route.js](<../src/app/api/alerts/refresh/route.js>) |
| GET | `/api/alerts` | alert.read | [route.js](<../src/app/api/alerts/route.js>) |
| PATCH | `/api/alerts/:id` | alert.handle | [route.js](<../src/app/api/alerts/[id]/route.js>) |
| POST | `/api/auth/login` | Công khai | [route.ts](<../src/app/api/auth/login/route.ts>) |
| POST | `/api/auth/logout` | Phiên hợp lệ | [route.ts](<../src/app/api/auth/logout/route.ts>) |
| GET | `/api/auth/me` | Phiên hợp lệ | [route.ts](<../src/app/api/auth/me/route.ts>) |
| POST | `/api/auth/change-password` | Phiên hợp lệ | [route.ts](<../src/app/api/auth/change-password/route.ts>) |
| GET | `/api/catalogs/import/template` | catalog.manage | [route.js](<../src/app/api/catalogs/import/template/route.js>) |
| POST | `/api/catalogs/import/preview` | catalog.manage | [route.js](<../src/app/api/catalogs/import/preview/route.js>) |
| POST | `/api/catalogs/import/commit` | catalog.manage | [route.js](<../src/app/api/catalogs/import/commit/route.js>) |
| GET | `/api/catalogs/:type` | catalog.read | [route.ts](<../src/app/api/catalogs/[type]/route.ts>) |
| POST | `/api/catalogs/:type` | catalog.manage hoặc permit.write khi thêm organizations | [route.ts](<../src/app/api/catalogs/[type]/route.ts>) |
| PATCH | `/api/catalogs/:type/:id` | catalog.manage | [route.ts](<../src/app/api/catalogs/[type]/[id]/route.ts>) |
| GET | `/api/inspections` | inspection.read | [route.js](<../src/app/api/inspections/route.js>) |
| GET | `/api/findings` | inspection.read | [route.js](<../src/app/api/findings/route.js>) |
| GET | `/api/inspections/:id` | inspection.read | [route.js](<../src/app/api/inspections/[id]/route.js>) |
| POST | `/api/inspections` | inspection.write | [route.js](<../src/app/api/inspections/route.js>) |
| PATCH | `/api/inspections/:id` | inspection.write | [route.js](<../src/app/api/inspections/[id]/route.js>) |
| POST | `/api/inspections/:id/findings` | inspection.write | [route.js](<../src/app/api/inspections/[id]/findings/route.js>) |
| PATCH | `/api/findings/:id` | inspection.write | [route.js](<../src/app/api/findings/[id]/route.js>) |
| POST | `/api/findings/:id/remediations` | inspection.write | [route.js](<../src/app/api/findings/[id]/remediations/route.js>) |
| POST | `/api/findings/:id/verify` | inspection.verify | [route.js](<../src/app/api/findings/[id]/verify/route.js>) |
| POST | `/api/inspections/:id/files` | inspection.write | [route.js](<../src/app/api/inspections/[id]/files/route.js>) |
| GET | `/api/inspections/:id/files/:fileId` | inspection.read | [route.js](<../src/app/api/inspections/[id]/files/[fileId]/route.js>) |
| GET | `/api/health` | Công khai | [route.ts](<../src/app/api/health/route.ts>) |
| GET | `/api/system/info` | Phiên hợp lệ | [route.js](<../src/app/api/system/info/route.js>) |
| GET | `/api/system/status` | system.config | [route.js](<../src/app/api/system/status/route.js>) |
| GET | `/api/system/notifications` | system.config | [route.js](<../src/app/api/system/notifications/route.js>) |
| POST | `/api/system/notifications/run` | system.config | [route.js](<../src/app/api/system/notifications/run/route.js>) |
| GET | `/api/offices` | catalog.read | [route.ts](<../src/app/api/offices/route.ts>) |
| POST | `/api/offices` | catalog.manage | [route.ts](<../src/app/api/offices/route.ts>) |
| PATCH | `/api/offices/:id` | catalog.manage | [route.ts](<../src/app/api/offices/[id]/route.ts>) |
| GET | `/api/roles/matrix` | role.view | [route.ts](<../src/app/api/roles/matrix/route.ts>) |
| GET | `/api/audit-logs` | audit.view | [route.ts](<../src/app/api/audit-logs/route.ts>) |
| GET | `/api/permits/status-counts` | permit.read | [route.ts](<../src/app/api/permits/status-counts/route.ts>) |
| GET | `/api/permits/import/template` | permit.import | [route.js](<../src/app/api/permits/import/template/route.js>) |
| POST | `/api/permits/import/preview` | permit.import | [route.js](<../src/app/api/permits/import/preview/route.js>) |
| POST | `/api/permits/import/report` | permit.import | [route.js](<../src/app/api/permits/import/report/route.js>) |
| POST | `/api/permits/import/commit` | permit.import | [route.js](<../src/app/api/permits/import/commit/route.js>) |
| GET | `/api/permits` | permit.read | [route.ts](<../src/app/api/permits/route.ts>) |
| GET | `/api/permits/:id` | permit.read | [route.ts](<../src/app/api/permits/[id]/route.ts>) |
| POST | `/api/permits` | permit.write | [route.ts](<../src/app/api/permits/route.ts>) |
| PATCH | `/api/permits/:id` | permit.write | [route.ts](<../src/app/api/permits/[id]/route.ts>) |
| POST | `/api/permits/:id/confirm` | permit.confirm | [route.ts](<../src/app/api/permits/[id]/confirm/route.ts>) |
| POST | `/api/permits/:id/events` | permit.confirm | [route.ts](<../src/app/api/permits/[id]/events/route.ts>) |
| POST | `/api/permits/:id/void` | permit.confirm | [route.ts](<../src/app/api/permits/[id]/void/route.ts>) |
| POST | `/api/permits/:id/requests` | permit.write | [route.ts](<../src/app/api/permits/[id]/requests/route.ts>) |
| GET | `/api/permits/requests/list` | permit.read | [route.ts](<../src/app/api/permits/requests/list/route.ts>) |
| POST | `/api/permits/requests/:rid/approve` | permit.confirm | [route.ts](<../src/app/api/permits/requests/[rid]/approve/route.ts>) |
| POST | `/api/permits/requests/:rid/reject` | permit.confirm | [route.ts](<../src/app/api/permits/requests/[rid]/reject/route.ts>) |
| POST | `/api/permits/:id/files` | permit.write | [route.js](<../src/app/api/permits/[id]/files/route.js>) |
| GET | `/api/permits/:id/files/:fileId` | permit.read | [route.js](<../src/app/api/permits/[id]/files/[fileId]/route.js>) |
| GET | `/api/reports/dashboard` | report.view | [route.js](<../src/app/api/reports/dashboard/route.js>) |
| GET | `/api/reports/export` | report.view | [route.js](<../src/app/api/reports/export/route.js>) |
| GET | `/api/users` | user.manage | [route.ts](<../src/app/api/users/route.ts>) |
| GET | `/api/users/:id` | user.manage | [route.ts](<../src/app/api/users/[id]/route.ts>) |
| POST | `/api/users` | user.manage | [route.ts](<../src/app/api/users/route.ts>) |
| PATCH | `/api/users/:id` | user.manage | [route.ts](<../src/app/api/users/[id]/route.ts>) |
| POST | `/api/users/:id/reset-password` | user.manage | [route.ts](<../src/app/api/users/[id]/reset-password/route.ts>) |
| POST | `/api/users/:id/unlock` | user.manage | [route.ts](<../src/app/api/users/[id]/unlock/route.ts>) |

## Trang trong ứng dụng Next.js

| URL | Tệp |
|---|---|
| `/` | [page.tsx](<../src/app/page.tsx>) |
| `/login` | [page.tsx](<../src/app/login/page.tsx>) |
| `/catalogs/import` | [page.jsx](<../src/app/catalogs/import/page.jsx>) |
| `/catalogs/[type]` | [page.tsx](<../src/app/catalogs/[type]/page.tsx>) |
| `/alerts` | [page.jsx](<../src/app/alerts/page.jsx>) |
| `/findings` | [page.jsx](<../src/app/findings/page.jsx>) |
| `/inspections/[id]` | [page.jsx](<../src/app/inspections/[id]/page.jsx>) |
| `/dashboard` | [page.tsx](<../src/app/dashboard/page.tsx>) |
| `/change-password` | [page.tsx](<../src/app/change-password/page.tsx>) |
| `/permits/[id]/edit` | [page.tsx](<../src/app/permits/[id]/edit/page.tsx>) |
| `/offices` | [page.tsx](<../src/app/offices/page.tsx>) |
| `/inspections` | [page.jsx](<../src/app/inspections/page.jsx>) |
| `/inspections/new` | [page.jsx](<../src/app/inspections/new/page.jsx>) |
| `/permits` | [page.tsx](<../src/app/permits/page.tsx>) |
| `/permits/new` | [page.tsx](<../src/app/permits/new/page.tsx>) |
| `/permits/import` | [page.jsx](<../src/app/permits/import/page.jsx>) |
| `/roles` | [page.tsx](<../src/app/roles/page.tsx>) |
| `/requests` | [page.tsx](<../src/app/requests/page.tsx>) |
| `/permits/[id]` | [page.tsx](<../src/app/permits/[id]/page.tsx>) |
| `/users` | [page.tsx](<../src/app/users/page.tsx>) |
| `/system` | [page.jsx](<../src/app/system/page.jsx>) |
| `/audit` | [page.tsx](<../src/app/audit/page.tsx>) |
| `/reports` | [page.jsx](<../src/app/reports/page.jsx>) |
