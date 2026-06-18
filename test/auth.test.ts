import { describe, expect, it } from 'vitest';
import { assertGptActionSecret, buildAtlassianBasicAuth } from '../src/security/auth';

describe('auth helpers', () => {
  it('rejects missing secret', () => {
    const request = new Request('https://example.com', { headers: {} });
    const response = assertGptActionSecret(request as any, { GPT_ACTION_SECRET: 'secret' } as any);
    expect(response).not.toBeNull();
    expect(response?.status).toBe(401);
  });

  it('accepts valid secret', () => {
    const request = new Request('https://example.com', { headers: { 'x-gpt-action-secret': 'secret' } });
    const response = assertGptActionSecret(request as any, { GPT_ACTION_SECRET: 'secret' } as any);
    expect(response).toBeNull();
  });

  it('builds basic auth header', () => {
    const auth = buildAtlassianBasicAuth('user@example.com', 'token');
    expect(auth.startsWith('Basic ')).toBe(true);
  });
});
