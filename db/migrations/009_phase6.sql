-- Giai đoạn 6: vai trò theo đơn vị (bỏ Lãnh đạo Khu, thêm Phòng QLBT), khóa phiên bản, hủy bản ghi nhập nhầm,
-- đề xuất của Văn phòng, thông báo email, trạng thái hệ thống.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM users WHERE role_code = 'LANH_DAO') THEN
    RAISE EXCEPTION 'Còn tài khoản vai trò Lãnh đạo Khu: hãy chuyển các tài khoản này sang vai trò khác trước khi nâng cấp';
  END IF;
END $$;
DELETE FROM role_permissions WHERE role_code = 'LANH_DAO';
DELETE FROM roles WHERE code = 'LANH_DAO';
INSERT INTO roles (code, name, is_office_scoped) VALUES ('PHONG_QLBT', 'Phòng QLBT', false);
INSERT INTO role_permissions (role_code, permission_code)
  SELECT 'PHONG_QLBT', p FROM unnest(ARRAY['role.view','catalog.read','permit.read','alert.read','inspection.read','inspection.write','report.view']) p;

ALTER TABLE inspections ADD COLUMN version integer NOT NULL DEFAULT 1;
ALTER TABLE permits
  ADD COLUMN version integer NOT NULL DEFAULT 1,
  ADD COLUMN voided_at timestamptz,
  ADD COLUMN voided_by uuid REFERENCES users(id),
  ADD COLUMN void_reason text,
  ADD CONSTRAINT permits_void_chk CHECK ((voided_at IS NULL) = (void_reason IS NULL));
-- Số giấy phép duy nhất trong từng cơ quan cấp (không phân biệt hoa thường/khoảng trắng); bản ghi đã hủy không chiếm số
ALTER TABLE permits DROP CONSTRAINT permits_no_authority_uq;
CREATE UNIQUE INDEX permits_no_authority_uq ON permits (lower(btrim(permit_no)), authority_id) WHERE voided_at IS NULL;

CREATE OR REPLACE VIEW permit_status_v AS
WITH x AS (
  SELECT p.id, p.start_date, p.end_date, p.voided_at,
    GREATEST(p.end_date, COALESCE((SELECT max(e.new_end_date) FROM permit_events e
                                    WHERE e.permit_id = p.id AND e.event_type = 'GIA_HAN'), p.end_date)) AS effective_end_date,
    EXISTS (SELECT 1 FROM permit_events e WHERE e.permit_id = p.id AND e.event_type = 'GIA_HAN') AS is_extended,
    (SELECT e.event_type FROM permit_events e WHERE e.permit_id = p.id
       AND e.event_type IN ('TAM_DUNG','TIEP_TUC','THU_HOI','CHAM_DUT','HOAN_THANH')
       ORDER BY e.created_at DESC, e.id DESC LIMIT 1) AS last_state_event,
    (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS today,
    (SELECT COALESCE(max(t), 15) FROM alert_settings s, unnest(s.thresholds) AS t WHERE s.id = 1) AS warn_days
  FROM permits p
)
SELECT id, effective_end_date, is_extended, last_state_event,
  (effective_end_date - today) AS days_left,
  CASE WHEN voided_at IS NOT NULL THEN 'DA_HUY' ELSE
    CASE last_state_event
      WHEN 'THU_HOI' THEN 'DA_THU_HOI'
      WHEN 'CHAM_DUT' THEN 'DA_CHAM_DUT'
      WHEN 'HOAN_THANH' THEN 'DA_HOAN_THANH'
      WHEN 'TAM_DUNG' THEN 'DA_TAM_DUNG'
      ELSE CASE
        WHEN today < start_date THEN 'CHUA_DEN'
        WHEN today > effective_end_date THEN 'DA_HET_HAN'
        WHEN effective_end_date - today <= warn_days THEN 'SAP_HET_HAN'
        ELSE 'DANG_THI_CONG' END
    END
  END AS status
FROM x;

CREATE TABLE permit_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  permit_id uuid NOT NULL REFERENCES permits(id),
  request_type text NOT NULL CHECK (request_type IN ('GIA_HAN','DIEU_CHINH','TAM_DUNG','TIEP_TUC','THU_HOI','CHAM_DUT','HOAN_THANH')),
  new_end_date date, doc_no text, doc_date date, note text,
  status text NOT NULL DEFAULT 'CHO_XU_LY' CHECK (status IN ('CHO_XU_LY','DA_DUYET','TU_CHOI')),
  created_by uuid REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(),
  handled_by uuid REFERENCES users(id), handled_at timestamptz, response text
);
CREATE INDEX permit_requests_status_idx ON permit_requests (status, created_at DESC);
CREATE INDEX permit_requests_permit_idx ON permit_requests (permit_id);
CREATE UNIQUE INDEX permit_requests_pending_uq ON permit_requests (permit_id, request_type) WHERE status = 'CHO_XU_LY';

CREATE TABLE system_state (key text PRIMARY KEY, value text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE notification_log (
  id bigserial PRIMARY KEY, at timestamptz NOT NULL DEFAULT now(), kind text NOT NULL, user_id uuid, recipient text NOT NULL,
  subject text NOT NULL, items integer NOT NULL, status text NOT NULL CHECK (status IN ('SENT','FAILED')), error text
);
CREATE INDEX notification_log_at_idx ON notification_log (at DESC);
