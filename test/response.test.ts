import { describe, expect, it } from 'vitest';
import { jsonOk, jsonError } from '../src/utils/response';

describe('response helpers', () => {
  it('returns success envelope', () => {
    const response = jsonOk({ foo: 'bar' });
    expect(response.status).toBe(200);
  });

  it('returns error envelope', () => {
    const response = jsonError('TEST_ERROR', 'A test error', 400, { foo: 'bar' });
    expect(response.status).toBe(400);
  });
});
