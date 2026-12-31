import { endpoint } from "@/services/operations/handler.js";
import { AlertsController } from "@/services/operations/alerts.controller.js";
export const PATCH = endpoint(
  AlertsController,
  "alert.handle",
  "json",
  (service, { params, user, body, uuid }) =>
    service.handle(uuid(params.id), body, user),
);
