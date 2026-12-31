import { endpoint } from "@/services/operations/handler.js";
import { ReportsController } from "@/services/operations/reports.controller.js";
export const GET = endpoint(
  ReportsController,
  "report.view",
  "read",
  (service, { q, user }) => service.dashboard(q, user),
);
