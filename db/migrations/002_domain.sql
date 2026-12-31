-- Lược đồ nghiệp vụ theo ERD Giai đoạn 1 (chức năng triển khai ở Giai đoạn 3)
CREATE TABLE issuing_authorities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE, name text NOT NULL, is_active boolean NOT NULL DEFAULT true
);
CREATE TABLE routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE, name text NOT NULL,
  road_class text NOT NULL DEFAULT 'QL' CHECK (road_class IN ('QL','CAO_TOC','KHAC')),
  is_active boolean NOT NULL DEFAULT true
);
CREATE TABLE jurisdictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE, name text NOT NULL,
  office_id uuid REFERENCES offices(id), is_active boolean NOT NULL DEFAULT true
);
CREATE TABLE organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE, name text NOT NULL, tax_code text, address text,
  is_active boolean NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX organizations_name_uq ON organizations (lower(name));
CREATE TABLE projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL, organization_id uuid REFERENCES organizations(id)
);
CREATE TABLE permits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  permit_no text NOT NULL,
  issue_date date NOT NULL,
  authority_id uuid NOT NULL REFERENCES issuing_authorities(id),
  issuer_type text NOT NULL CHECK (issuer_type IN ('KHU','KHAC')),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  project_id uuid REFERENCES projects(id),
  work_name text NOT NULL,
  content text,
  route_id uuid NOT NULL REFERENCES routes(id),
  km_start_m integer NOT NULL CHECK (km_start_m >= 0),
  km_end_m integer NOT NULL,
  jurisdiction_id uuid REFERENCES jurisdictions(id),
  office_id uuid NOT NULL REFERENCES offices(id),
  start_date date NOT NULL,
  end_date date NOT NULL,
  manual_status text CHECK (manual_status IN ('TAM_DUNG','THU_HOI','HOAN_THANH','CHAM_DUT')),
  conditions text,
  confirmed_at timestamptz,
  confirmed_by uuid REFERENCES users(id),
  is_sample boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES users(id),
  updated_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT permits_km_chk CHECK (km_start_m <= km_end_m),
  CONSTRAINT permits_date_chk CHECK (start_date <= end_date),
  CONSTRAINT permits_no_authority_uq UNIQUE (permit_no, authority_id)
);
CREATE INDEX permits_end_date_idx ON permits (end_date);
CREATE INDEX permits_route_km_idx ON permits (route_id, km_start_m, km_end_m);
CREATE INDEX permits_office_idx ON permits (office_id);
CREATE TABLE permit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  permit_id uuid NOT NULL REFERENCES permits(id),
  event_type text NOT NULL CHECK (event_type IN ('GIA_HAN','DIEU_CHINH','TAM_DUNG','THU_HOI','CHAM_DUT','HOAN_THANH')),
  doc_no text, doc_date date, new_end_date date, note text,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER permit_events_append_only BEFORE UPDATE OR DELETE ON permit_events
  FOR EACH ROW EXECUTE FUNCTION forbid_change();
CREATE TABLE permit_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  permit_id uuid NOT NULL REFERENCES permits(id),
  kind text NOT NULL CHECK (kind IN ('GIAY_PHEP','LIEN_QUAN')),
  file_name text NOT NULL, storage_key text NOT NULL UNIQUE,
  mime text NOT NULL, size_bytes bigint NOT NULL, sha256 text NOT NULL,
  uploaded_by uuid REFERENCES users(id), uploaded_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE alert_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  thresholds integer[] NOT NULL DEFAULT '{15,7,3}',
  updated_by uuid REFERENCES users(id), updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO alert_settings DEFAULT VALUES;
CREATE TABLE alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  permit_id uuid NOT NULL REFERENCES permits(id),
  threshold text NOT NULL,
  handling_status text NOT NULL DEFAULT 'CHUA_XU_LY' CHECK (handling_status IN ('CHUA_XU_LY','DA_DON_DOC','DA_PHAN_HOI','DONG')),
  note text, handled_by uuid REFERENCES users(id), handled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (permit_id, threshold)
);
CREATE TABLE inspections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  permit_id uuid NOT NULL REFERENCES permits(id),
  office_id uuid NOT NULL REFERENCES offices(id),
  inspect_date date NOT NULL, location text,
  route_id uuid REFERENCES routes(id), km_from_m integer, km_to_m integer,
  inspectors text, content text, result text, actual_status text, compliance text,
  status text NOT NULL DEFAULT 'CHUA_KIEM_TRA' CHECK (status IN ('CHUA_KIEM_TRA','DA_KIEM_TRA','CO_TON_TAI','DANG_KHAC_PHUC','DA_KHAC_PHUC','CHUA_KHAC_PHUC','DA_HOAN_THANH')),
  is_sample boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES users(id), updated_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX inspections_permit_idx ON inspections (permit_id, inspect_date DESC);
CREATE TABLE findings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES inspections(id),
  description text NOT NULL, requirement text, due_date date,
  status text NOT NULL DEFAULT 'CAN_KHAC_PHUC' CHECK (status IN ('CAN_KHAC_PHUC','DANG_KHAC_PHUC','DA_KHAC_PHUC','CHUA_KHAC_PHUC','DA_HOAN_THANH')),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE finding_remediations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  finding_id uuid NOT NULL REFERENCES findings(id),
  result text NOT NULL, reported_at timestamptz NOT NULL DEFAULT now(),
  reported_by uuid REFERENCES users(id), verified_by uuid REFERENCES users(id), verified_at timestamptz
);
CREATE TABLE inspection_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES inspections(id),
  finding_id uuid REFERENCES findings(id),
  kind text NOT NULL CHECK (kind IN ('ANH','BIEN_BAN')),
  file_name text NOT NULL, storage_key text NOT NULL UNIQUE,
  mime text NOT NULL, size_bytes bigint NOT NULL, sha256 text NOT NULL,
  uploaded_by uuid REFERENCES users(id), uploaded_at timestamptz NOT NULL DEFAULT now()
);
