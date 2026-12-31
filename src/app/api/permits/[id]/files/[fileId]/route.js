import { endpoint } from "@/services/operations/handler.js";
import { PermitsController } from "@/services/operations/permits.controller.js";
export const GET = endpoint(
  PermitsController,
  "permit.read",
  "read",
  (service, { params, res, uuid }) =>
    service.download(uuid(params.id), uuid(params.fileId), res),
);
