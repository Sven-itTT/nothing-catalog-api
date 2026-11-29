import { HttpError } from '../utils/httpError.js';

/** Translate Prisma/database errors into predictable HTTP statuses. */
function mapDatabaseError(error) {
  switch (error.code) {
    case 'P2002':
      return new HttpError(409, 'Resource with these unique values already exists', {
        fields: error.meta?.target,
      });
    case 'P2003':
      return new HttpError(409, 'Related record does not exist or cannot be referenced');
    case 'P2014':
      return new HttpError(400, 'The requested relation is invalid');
    case 'P2023':
      return new HttpError(400, 'Malformed database value');
    case 'P2025':
      return new HttpError(404, 'Record not found');
    default:
      return null;
  }
}

export function notFoundHandler(req, _res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(error, req, res, _next) {
  if (res.headersSent) return;

  let httpError;
  if (error instanceof HttpError) {
    httpError = error;
  } else if (error.type === 'entity.parse.failed' || error.status === 400) {
    httpError = new HttpError(400, 'Malformed JSON request');
  } else {
    httpError = mapDatabaseError(error) || new HttpError(500, 'Internal server error');
  }

  // Log diagnostics without bodies, tokens or password hashes.
  if (httpError.status >= 500) {
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}: ${error.message}`);
  }

  res.status(httpError.status).json({
    error: {
      message: httpError.message,
      ...(httpError.details ? { details: httpError.details } : {}),
    },
  });
}
