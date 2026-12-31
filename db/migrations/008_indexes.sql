-- Giai đoạn 5: chỉ mục hiệu năng (phát hiện khi đo với 20.000 giấy phép: danh sách 42 giây, dashboard 55 giây)
CREATE INDEX permit_events_permit_idx ON permit_events (permit_id, created_at DESC, id DESC);
CREATE INDEX permit_events_permit_type_idx ON permit_events (permit_id, event_type);
CREATE INDEX findings_inspection_idx ON findings (inspection_id);
CREATE INDEX findings_open_due_idx ON findings (status, due_date);
CREATE INDEX inspections_office_idx ON inspections (office_id, inspect_date DESC);
CREATE INDEX inspections_status_idx ON inspections (status);
CREATE INDEX alerts_permit_idx ON alerts (permit_id, created_at DESC);
CREATE INDEX permit_files_permit_idx ON permit_files (permit_id);
CREATE INDEX inspection_files_insp_idx ON inspection_files (inspection_id);
CREATE INDEX finding_remediations_finding_idx ON finding_remediations (finding_id);
CREATE INDEX permits_authority_idx ON permits (authority_id);
CREATE INDEX permits_organization_idx ON permits (organization_id);
CREATE INDEX permits_jurisdiction_idx ON permits (jurisdiction_id);
CREATE INDEX permits_issue_date_idx ON permits (issue_date DESC);
