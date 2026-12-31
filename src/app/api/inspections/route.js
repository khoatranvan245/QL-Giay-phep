import { endpoint } from "@/services/operations/handler.js";
import { InspectionsController } from "@/services/operations/inspections.controller.js";
export const GET = endpoint(
  InspectionsController,
  "inspection.read",
  "read",
  (service, { q }) => service.list(q),
);
export const POST = endpoint(
  InspectionsController,
  "inspection.write",
  "json",
  (service, { user, body }) => service.create(body, user),
);
