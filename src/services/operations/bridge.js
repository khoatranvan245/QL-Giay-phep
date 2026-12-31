import { ApiError } from "@/lib/http";
function httpError(status) {
  return class extends ApiError {
    constructor(msg) {
      super(status, msg || "Không tìm thấy dữ liệu.");
    }
  };
}
export const BadRequestException = httpError(400),
  ForbiddenException = httpError(403),
  ConflictException = httpError(409),
  NotFoundException = httpError(404);
export class StreamableFile {
  constructor(data) {
    this.data = data;
  }
}
