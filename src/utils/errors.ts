import { pool } from "../db.js";

export class HttpError extends Error {
  status: number;
  details?: any;
  constructor(status: number, message: string, details?: any) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function notFound(message = "Not Found") {
  return new HttpError(404, message);
}

export function badRequest(message = "Bad Request", details?: any) {
  return new HttpError(400, message, details);
}

export function unauthorized(message = "Unauthorized") {
  return new HttpError(401, message);
}

export function forbidden(message = "Forbidden") {
  return new HttpError(403, message);
}

export function conflict(message = "Conflict") {
  return new HttpError(409, message);
}
