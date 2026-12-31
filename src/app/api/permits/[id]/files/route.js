import { endpoint } from "@/services/operations/handler.js";
import { PermitsController } from "@/services/operations/permits.controller.js";
export const POST = endpoint(
  PermitsController,
  "permit.write",
  "file",
  (service, { q, params, req, user, body, uuid }) =>
    service.upload(
      uuid(params.id),
      { body },
      q.kind,
      req.headers.get("x-file-name"),
      user,
    ),
);
