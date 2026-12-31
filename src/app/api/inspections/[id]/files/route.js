import { endpoint } from "@/services/operations/handler.js";
import { InspectionsController } from "@/services/operations/inspections.controller.js";
export const POST = endpoint(
  InspectionsController,
  "inspection.write",
  "file",
  (service, { q, params, req, user, body, uuid }) =>
    service.upload(
      uuid(params.id),
      { body },
      q.kind,
      q.findingId,
      req.headers.get("x-file-name"),
      user,
    ),
);
