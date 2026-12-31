import { endpoint } from "@/services/operations/handler.js";
import { AlertsController } from "@/services/operations/alerts.controller.js";
export const GET = endpoint(
  AlertsController,
  "alert.read",
  "read",
  (service, {}) => service.settings(),
);
export const PATCH = endpoint(
  AlertsController,
  "system.config",
  "json",
  (service, { user, body }) => service.setSettings(body, user),
);
