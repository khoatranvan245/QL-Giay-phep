import { endpoint } from "@/services/operations/handler.js";
import { InspectionsController } from "@/services/operations/inspections.controller.js";
export const GET = endpoint(
  InspectionsController,
  "inspection.read",
  "read",
  (service, { params, res, uuid }) =>
    service.download(uuid(params.id), uuid(params.fileId), res),
);
