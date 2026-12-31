import { endpoint } from "@/services/operations/handler.js";
import { CatalogImportController } from "@/services/operations/catalog-import.controller.js";
export const POST = endpoint(
  CatalogImportController,
  "catalog.manage",
  "excel",
  (service, { user, body }) => service.commit({ body }, user),
);
