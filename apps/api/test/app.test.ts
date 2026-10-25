import { apiErrorSchema } from '@lostfind/shared';
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { errorHandler } from '../src/middleware/errorHandler';
import { validate } from '../src/middleware/validate';
import { makeApp } from './helpers';

describe('app basics', () => {
  const { app } = makeApp();

  it('GET /health reports the database as reachable', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', database: 'ok' });
  });

  it('sets security headers and hides the framework', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('answers unknown routes with the shared error shape', async () => {
    const res = await request(app).get('/nope');
    expect(res.status).toBe(404);
    expect(apiErrorSchema.parse(res.body).code).toBe('NOT_FOUND');
  });

  it('rejects a body that is not valid JSON with 400 VALIDATION', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{not json');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION');
  });
});

describe('validate middleware', () => {
  const schema = z.object({
    email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email')),
    count: z.number().int(),
  });
  const app = express()
    .use(express.json())
    .post('/', validate(schema), (req, res) => res.json(req.body))
    .use(errorHandler);

  it('passes the parsed body on to the handler', async () => {
    const res = await request(app).post('/').send({ email: ' A@B.LK ', count: 2, extra: true });
    expect(res.status).toBe(200);
    // Trimmed, lower-cased, and unknown keys dropped.
    expect(res.body).toEqual({ email: 'a@b.lk', count: 2 });
  });

  it('returns one message per invalid field', async () => {
    const res = await request(app).post('/').send({ email: 'nope', count: 1.5 });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION');
    expect(Object.keys(res.body.fieldErrors).sort()).toEqual(['count', 'email']);
    expect(res.body.fieldErrors.email).toBe('Enter a valid email');
  });
});
