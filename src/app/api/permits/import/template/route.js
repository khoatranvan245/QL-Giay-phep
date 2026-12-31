import { endpoint } from "@/services/operations/handler.js";
import { PermitsController } from "@/services/operations/permits.controller.js";
export const GET = endpoint(
  PermitsController,
  "permit.import",
  "read",
  (service, { res }) => service.template(res),
);
