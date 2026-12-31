import { endpoint } from "@/services/operations/handler.js";
import { MiscController } from "@/services/operations/misc.controller.js";
export const GET = endpoint(
  MiscController,
  "system.config",
  "read",
  (service, {}) => service.notifications(),
);
