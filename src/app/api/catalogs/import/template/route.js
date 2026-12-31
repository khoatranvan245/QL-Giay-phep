import { endpoint } from "@/services/operations/handler.js";
import { CatalogImportController } from "@/services/operations/catalog-import.controller.js";
export const GET = endpoint(
  CatalogImportController,
  "catalog.manage",
  "read",
  (service, { res }) => service.template(res),
);
