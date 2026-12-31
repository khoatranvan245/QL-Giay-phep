-- Giai đoạn 3: tiến độ, mã tự sinh, trạng thái giấy phép tính theo ngày
ALTER TABLE permits
  ADD COLUMN progress_note text,
  ADD COLUMN progress_percent integer CHECK (progress_percent BETWEEN 0 AND 100),
  ADD COLUMN progress_updated_at timestamptz;

ALTER TABLE permit_events DROP CONSTRAINT permit_events_event_type_check;
ALTER TABLE permit_events ADD CONSTRAINT permit_events_event_type_check
  CHECK (event_type IN ('GIA_HAN','DIEU_CHINH','TAM_DUNG','TIEP_TUC','THU_HOI','CHAM_DUT','HOAN_THANH'));

CREATE SEQUENCE permit_code_seq;
CREATE SEQUENCE inspection_code_seq;

-- Trạng thái hiển thị = trạng thái do người dùng ghi nhận (sự kiện) nếu có, nếu không thì tính theo ngày.
-- Giấy phép gốc không bị sửa: ngày hết hạn hiệu lực = ngày gốc hoặc ngày gia hạn lớn nhất.
CREATE VIEW permit_status_v AS
WITH x AS (
  SELECT p.id, p.start_date, p.end_date,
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
  END AS status
FROM x;
