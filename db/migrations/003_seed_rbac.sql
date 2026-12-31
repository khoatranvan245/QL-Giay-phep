-- Vai trò và quyền (danh mục hệ thống, không phải dữ liệu mẫu)
INSERT INTO roles (code, name, is_office_scoped) VALUES
 ('QUAN_TRI','Quản trị hệ thống',false),
 ('LANH_DAO','Lãnh đạo Khu',false),
 ('PHONG_QL_TCGT','Phòng QL,TCGT',false),
 ('VAN_PHONG','Văn phòng Quản lý đường bộ',true);
INSERT INTO permissions (code, description) VALUES
 ('user.manage','Quản lý tài khoản và phân quyền'),
 ('role.view','Xem ma trận phân quyền'),
 ('system.config','Cấu hình hệ thống'),
 ('system.backup','Sao lưu và phục hồi'),
 ('audit.view','Xem nhật ký hệ thống'),
 ('catalog.read','Xem danh mục'),
 ('catalog.manage','Quản lý danh mục'),
 ('permit.read','Xem giấy phép'),
 ('permit.write','Tạo, sửa giấy phép'),
 ('permit.confirm','Xác nhận, gia hạn, thu hồi giấy phép'),
 ('permit.import','Nhập giấy phép từ Excel'),
 ('alert.read','Xem cảnh báo'),
 ('alert.handle','Xử lý cảnh báo'),
 ('inspection.read','Xem kiểm tra hiện trường'),
 ('inspection.write','Lập kế hoạch, nhập kết quả kiểm tra'),
 ('inspection.verify','Xác nhận hoàn thành xử lý tồn tại'),
 ('report.view','Xem báo cáo, dashboard');
INSERT INTO role_permissions (role_code, permission_code) VALUES
 ('QUAN_TRI','user.manage'),('QUAN_TRI','role.view'),('QUAN_TRI','system.config'),('QUAN_TRI','system.backup'),
 ('QUAN_TRI','audit.view'),('QUAN_TRI','catalog.read'),('QUAN_TRI','catalog.manage'),('QUAN_TRI','permit.read'),
 ('QUAN_TRI','alert.read'),('QUAN_TRI','inspection.read'),('QUAN_TRI','report.view'),
 ('LANH_DAO','role.view'),('LANH_DAO','audit.view'),('LANH_DAO','catalog.read'),('LANH_DAO','permit.read'),
 ('LANH_DAO','alert.read'),('LANH_DAO','inspection.read'),('LANH_DAO','report.view'),
 ('PHONG_QL_TCGT','role.view'),('PHONG_QL_TCGT','audit.view'),('PHONG_QL_TCGT','catalog.read'),('PHONG_QL_TCGT','catalog.manage'),
 ('PHONG_QL_TCGT','permit.read'),('PHONG_QL_TCGT','permit.write'),('PHONG_QL_TCGT','permit.confirm'),
 ('PHONG_QL_TCGT','permit.import'),('PHONG_QL_TCGT','alert.read'),('PHONG_QL_TCGT','alert.handle'),
 ('PHONG_QL_TCGT','inspection.read'),('PHONG_QL_TCGT','inspection.write'),('PHONG_QL_TCGT','inspection.verify'),
 ('PHONG_QL_TCGT','report.view'),
 ('VAN_PHONG','catalog.read'),('VAN_PHONG','permit.read'),('VAN_PHONG','permit.write'),
 ('VAN_PHONG','alert.read'),('VAN_PHONG','alert.handle'),('VAN_PHONG','inspection.read'),
 ('VAN_PHONG','inspection.write'),('VAN_PHONG','report.view');
