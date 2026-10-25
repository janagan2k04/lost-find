import type { ErrorRequestHandler, RequestHandler } from 'express';
import { HttpError } from '../errors';

/** Any path no router matched. */
export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new HttpError(404, 'NOT_FOUND', 'Route not found.'));
};

/**
 * The last middleware: turns every thrown error into the shared JSON error shape.
 * Unexpected errors are logged and answered with a generic 500, so internals
 * (stack traces, SQL, Asgardeo responses) never reach the client.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json(err.toBody());
    return;
  }

  // Errors raised by express.json() carry a `type` and a 4xx status.
  const type = (err as { type?: string }).type;
  if (type === 'entity.parse.failed') {
    res.status(400).json({ code: 'VALIDATION', message: 'The request body is not valid JSON.' });
    return;
  }
  if (type === 'entity.too.large') {
    res.status(413).json({ code: 'VALIDATION', message: 'The request body is too large.' });
    return;
  }

  console.error(err);
  res.status(500).json({ code: 'SERVER_ERROR', message: 'Something went wrong on the server.' });
};
