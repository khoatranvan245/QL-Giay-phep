import { endpoint } from "@/services/operations/handler.js";
import { MiscController } from "@/services/operations/misc.controller.js";
export const POST = endpoint(
  MiscController,
  "system.config",
  "empty",
  (service, { user }) => service.runDigest(user),
);
