import { endpoint } from "@/services/operations/handler.js";
import { AlertsController } from "@/services/operations/alerts.controller.js";
export const POST = endpoint(
  AlertsController,
  "alert.handle",
  "empty",
  (service, {}) => service.refresh(),
);
