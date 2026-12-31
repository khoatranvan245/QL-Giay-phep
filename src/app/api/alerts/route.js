import { endpoint } from "@/services/operations/handler.js";
import { AlertsController } from "@/services/operations/alerts.controller.js";
export const GET = endpoint(
  AlertsController,
  "alert.read",
  "read",
  (service, { q }) =>
    service.list(q.bucket, q.officeId, q.handling, q.page, q.pageSize),
);
