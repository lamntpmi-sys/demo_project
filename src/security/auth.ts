import { Env } from '../types';

const BASIC_AUTH_PREFIX = 'Basic ';

export function assertGptActionSecret(request: Request, env: Env): Response | null {
  const secret = request.headers.get('x-gpt-action-secret');
  if (!secret || secret !== env.GPT_ACTION_SECRET) {
    return new Response(
      JSON.stringify({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Missing or invalid x-gpt-action-secret',
        },
      }),
      { status: 401, headers: { 'content-type': 'application/json' } }
    );
  }

  return null;
}

export function buildAtlassianBasicAuth(email: string, apiToken: string): string {
  const raw = `${email}:${apiToken}`;
  if (typeof btoa === 'function') {
    return `${BASIC_AUTH_PREFIX}${btoa(raw)}`;
  }

  if (typeof (globalThis as any).Buffer !== 'undefined') {
    return `${BASIC_AUTH_PREFIX}${(globalThis as any).Buffer.from(raw).toString('base64')}`;
  }

  throw new Error('No available base64 encoder for Atlassian auth');
}
