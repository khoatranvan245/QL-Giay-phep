import { endpoint } from "@/services/operations/handler.js";
import { InspectionsController } from "@/services/operations/inspections.controller.js";
export const GET = endpoint(
  InspectionsController,
  "inspection.read",
  "read",
  (service, { params, uuid }) => service.get(uuid(params.id)),
);
export const PATCH = endpoint(
  InspectionsController,
  "inspection.write",
  "json",
  (service, { params, user, body, uuid }) =>
    service.update(uuid(params.id), body, user),
);
