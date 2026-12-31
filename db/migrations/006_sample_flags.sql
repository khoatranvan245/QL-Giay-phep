-- Giai đoạn 5: đánh dấu dữ liệu mẫu để không lẫn với dữ liệu chính thức
ALTER TABLE offices ADD COLUMN is_sample boolean NOT NULL DEFAULT false;
ALTER TABLE routes ADD COLUMN is_sample boolean NOT NULL DEFAULT false;
ALTER TABLE issuing_authorities ADD COLUMN is_sample boolean NOT NULL DEFAULT false;
ALTER TABLE organizations ADD COLUMN is_sample boolean NOT NULL DEFAULT false;
ALTER TABLE jurisdictions ADD COLUMN is_sample boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN is_sample boolean NOT NULL DEFAULT false;
