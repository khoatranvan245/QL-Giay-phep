import { endpoint } from "@/services/operations/handler.js";
import { InspectionsController } from "@/services/operations/inspections.controller.js";
export const POST = endpoint(
  InspectionsController,
  "inspection.verify",
  "json",
  (service, { params, user, body, uuid }) =>
    service.verify(uuid(params.id), body, user),
);
