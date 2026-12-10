import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { validationError } from '../errors';

/** Parses `input` with a shared zod schema, or throws 400 VALIDATION. */
export function parse<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) throw validationError(result.error);
  return result.data;
}

/**
 * Validates the request body or query string with a shared zod schema before the handler runs,
 * and replaces it with the parsed value (trimmed, lower-cased, defaults applied). The app
 * validates with the same schemas, so both sides reject exactly the same input.
 */
export function validate(
  schema: z.ZodType,
  from: 'body' | 'query' = 'body',
  /** Query keys that are lists: `?faculty=UCSC` arrives as a string, repeated keys as an array. */
  arrays: string[] = [],
): RequestHandler {
  return (req, _res, next) => {
    let input = req[from] as Record<string, unknown>;
    if (arrays.length) {
      input = { ...input };
      for (const key of arrays) {
        if (typeof input[key] === 'string') input[key] = [input[key]];
      }
    }
    const value = parse(schema, input);
    // Express 5 makes req.query a getter, so it is redefined rather than assigned.
    Object.defineProperty(req, from, { value, writable: true, configurable: true });
    next();
  };
}
