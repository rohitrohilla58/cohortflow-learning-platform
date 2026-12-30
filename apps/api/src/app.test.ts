import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from './app.js';

describe('CohortFlow API HTTP surface', () => {
  it('returns a healthy service response', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'ok', service: 'cohortflow-api' });
    expect(Number.isNaN(Date.parse(response.body.timestamp))).toBe(false);
  });

  it('returns a consistent JSON 404 for unknown routes', async () => {
    const response = await request(app).get('/api/v1/does-not-exist');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'The requested resource was not found.' },
    });
  });
});
