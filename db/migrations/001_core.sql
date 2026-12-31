-- Giai đoạn 2: nền tảng xác thực, phân quyền, nhật ký kiểm toán
CREATE TABLE roles (
  code text PRIMARY KEY,
  name text NOT NULL,
  is_office_scoped boolean NOT NULL DEFAULT false
);
CREATE TABLE permissions (
  code text PRIMARY KEY,
  description text NOT NULL
);
CREATE TABLE role_permissions (
  role_code text NOT NULL REFERENCES roles(code) ON UPDATE CASCADE,
  permission_code text NOT NULL REFERENCES permissions(code) ON UPDATE CASCADE,
  PRIMARY KEY (role_code, permission_code)
);
CREATE TABLE offices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL,
  password_hash text NOT NULL,
  full_name text NOT NULL,
  email text,
  phone text,
  role_code text NOT NULL REFERENCES roles(code) ON UPDATE CASCADE,
  is_active boolean NOT NULL DEFAULT true,
  must_change_password boolean NOT NULL DEFAULT true,
  failed_attempts integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  token_version integer NOT NULL DEFAULT 0,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_username_format CHECK (username ~ '^[A-Za-z0-9._-]{3,50}$')
);
CREATE UNIQUE INDEX users_username_lower_uq ON users (lower(username));
CREATE TABLE user_offices (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  office_id uuid NOT NULL REFERENCES offices(id),
  PRIMARY KEY (user_id, office_id)
);
CREATE TABLE audit_logs (
  id bigserial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  entity text NOT NULL,
  entity_id text,
  action text NOT NULL,
  before jsonb,
  after jsonb,
  user_id uuid,
  username text,
  ip text
);
CREATE INDEX audit_logs_entity_idx ON audit_logs (entity, entity_id, at DESC);
CREATE INDEX audit_logs_at_idx ON audit_logs (at DESC);

-- Nhật ký chỉ được thêm, không sửa/xóa
CREATE FUNCTION forbid_change() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'Bảng % chỉ cho phép thêm mới', TG_TABLE_NAME;
END; $$ LANGUAGE plpgsql;
CREATE TRIGGER audit_logs_append_only BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION forbid_change();
