import { readStaged } from "@/lib/staged-uploads";
import { Readable } from "node:stream";
import { requireUser } from "@/lib/session";
import { ApiError, json, handleError, checkOrigin, input } from "@/lib/http";
import { uuid } from "@/services/directory";
import { StreamableFile } from "./bridge.js";
import { runOperation } from "./runtime.js";
import yauzl from "yauzl";

async function binary(req, excel, user) {
  checkOrigin(req);
  const limit = 20 * 1024 * 1024;
  if (!req.body || Number(req.headers.get("content-length")) > limit)
    throw new ApiError(413, "Tệp trống hoặc vượt quá 20 MiB.");
  if (req.headers.has("x-staged-id")) {
    const buffer = await readStaged(req.headers.get("x-staged-id"), user.id);
    if (excel) await checkWorkbook(buffer);
    return buffer;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req.body) {
    size += chunk.byteLength;
    if (size > limit) throw new ApiError(413, "Tệp vượt quá 20 MiB.");
    chunks.push(chunk);
  }
  const buffer = Buffer.concat(chunks);
  if (excel) await checkWorkbook(buffer);
  return buffer;
}
// Inspect the ZIP directory before asking ExcelJS to decompress the workbook.
function checkWorkbook(buffer) {
  return new Promise((resolve, reject) => {
    const fail = () =>
      reject(
        new ApiError(400, "Cần tệp XLSX hợp lệ, tối đa 64 MiB sau giải nén."),
      );
    yauzl.fromBuffer(buffer, { lazyEntries: true }, (err, zip) => {
      if (err) return fail();
      let size = 0,
        workbook = false;
      zip
        .on("error", fail)
        .on("end", () => (workbook ? resolve() : fail()))
        .on("entry", (e) => {
          size += e.uncompressedSize;
          if (
            size > 64 * 1024 ** 2 ||
            zip.entryCount > 2048 ||
            e.isEncrypted()
          ) {
            zip.close();
            return fail();
          }
          if (e.fileName === "xl/workbook.xml") workbook = true;
          zip.readEntry();
        });
      zip.readEntry();
    });
  });
}
export function endpoint(Controller, permission, mode, invoke) {
  return async (req, ctx) => {
    try {
      const user = await requireUser(permission);
      const params = await ctx.params,
        q = Object.fromEntries(new URL(req.url).searchParams);
      for (const k of [
        "officeId",
        "findingId",
        "permitId",
        "routeId",
        "organizationId",
        "authorityId",
        "jurisdictionId",
      ])
        if (q[k]) uuid(q[k]);
      const body =
        mode === "read"
          ? undefined
          : mode === "json"
            ? await input(req)
            : mode === "empty"
              ? checkOrigin(req)
              : await binary(req, mode === "excel", user);
      const headers = new Headers({ "Cache-Control": "private, no-store" });
      const res = {
        set: (name, value) => {
          if (typeof name === "string") headers.set(name, value);
          else for (const [k, v] of Object.entries(name)) headers.set(k, v);
        },
      };
      const result = await runOperation(
        async (deps) => {
          const service = new Controller(deps);
          return invoke(service, { user, params, req, q, body, res, uuid });
        },
        req.method !== "GET" || permission === "alert.read",
      );
      if (result instanceof StreamableFile)
        return new Response(
          result.data instanceof Readable
            ? Readable.toWeb(result.data)
            : Buffer.isBuffer(result.data)
              ? Readable.toWeb(Readable.from([result.data]))
              : result.data,
          { headers },
        );
      return json(result);
    } catch (error) {
      if (
        ["22P02", "22007", "22008", "22003", "23514", "23503"].includes(
          error?.code,
        )
      )
        return json({ message: "Kiểm tra mã, ngày và dữ liệu nhập." }, 400);
      if (error?.code === "23505")
        return json({ message: "Bản ghi đã tồn tại." }, 409);
      return handleError(error);
    }
  };
}
