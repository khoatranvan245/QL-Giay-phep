import * as modCommon from "./bridge.js";
// Chuyển từ nghiệp vụ Windows 0.2.0 cho Next.js.

import * as modCrypto from "crypto";
import * as modFs from "fs";
import * as modPromises from "fs/promises";
import * as modPath from "path";
const MAX = 20 * 1024 * 1024;
const SIGS = [
  {
    mime: "application/pdf",
    test: (b) => b.subarray(0, 5).toString("latin1") === "%PDF-",
  },
  {
    mime: "image/jpeg",
    test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    mime: "image/png",
    test: (b) => b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a",
  },
  {
    mime: "image/webp",
    test: (b) =>
      b.subarray(0, 4).toString("latin1") === "RIFF" &&
      b.subarray(8, 12).toString("latin1") === "WEBP",
  },
];
export class FilesService {
  constructor() {
    this.root =
      process.env.STORAGE_DIR || modPath.join(process.cwd(), "storage");
  }
  /** Kiểm tra nội dung thật của tệp (không tin phần mở rộng/Content-Type), lưu ngoài thư mục web. */
  async save(body, fileNameHeader) {
    if (!Buffer.isBuffer(body) || !body.length)
      throw new modCommon.BadRequestException(
        "Tệp trống hoặc định dạng không được hỗ trợ (chỉ PDF, JPG, PNG, WEBP)",
      );
    if (body.length > MAX)
      throw new modCommon.BadRequestException("Tệp vượt quá 20 MB");
    const sig = SIGS.find((s) => s.test(body));
    if (!sig)
      throw new modCommon.BadRequestException(
        "Chỉ chấp nhận PDF, JPG, PNG, WEBP",
      );
    let name = "tep";
    try {
      name = decodeURIComponent(fileNameHeader || "tep");
    } catch {}
    name = name.replace(/[\\/\r\n"]/g, "_").slice(0, 150) || "tep";
    const d = new Date();
    const rel = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${modCrypto.randomUUID()}`;
    const full = modPath.join(this.root, rel);
    await modPromises.mkdir(modPath.dirname(full), { recursive: true });
    await modPromises.writeFile(full, body, { mode: 0o640 });
    return {
      fileName: name,
      storageKey: rel,
      mime: sig.mime,
      sizeBytes: body.length,
      sha256: modCrypto.createHash("sha256").update(body).digest("hex"),
    };
  }
  open(storageKey) {
    if (!/^\d{4}\/\d{2}\/[0-9a-f-]{36}$/i.test(storageKey))
      throw new modCommon.NotFoundException();
    const full = modPath.join(this.root, storageKey);
    if (!modFs.existsSync(full))
      throw new modCommon.NotFoundException("Không tìm thấy tệp trên máy chủ");
    return modFs.createReadStream(full);
  }
}
