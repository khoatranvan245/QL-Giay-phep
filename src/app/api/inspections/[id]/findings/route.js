import { endpoint } from "@/services/operations/handler.js";
import { InspectionsController } from "@/services/operations/inspections.controller.js";
export const POST = endpoint(
  InspectionsController,
  "inspection.write",
  "json",
  (service, { params, user, body, uuid }) =>
    service.addFinding(uuid(params.id), body, user),
);
