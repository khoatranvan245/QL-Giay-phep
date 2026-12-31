import { endpoint } from "@/services/operations/handler.js";
import { PermitsController } from "@/services/operations/permits.controller.js";
export const POST = endpoint(
  PermitsController,
  "permit.import",
  "excel",
  (service, { user, res, body }) => service.report({ body }, user, res),
);
