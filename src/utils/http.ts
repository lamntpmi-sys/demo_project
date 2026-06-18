import { Env } from '../types';

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$|$/, '');
}

export async function atlassianGet(env: Env, path: string, query?: URLSearchParams): Promise<Response> {
  const baseUrl = stripTrailingSlash(env.ATLASSIAN_BASE_URL);
  const url = new URL(`${baseUrl}${path}`);
  if (query) {
    url.search = query.toString();
  }

  return fetch(url.toString(), {
    method: 'GET',
    headers: {
      Authorization: `Basic ${buildAuthValue(env)}`,
      Accept: 'application/json',
    },
  });
}

function buildAuthValue(env: Env): string {
  return buildBasicAuth(env.ATLASSIAN_EMAIL, env.ATLASSIAN_API_TOKEN);
}

function buildBasicAuth(email: string, apiToken: string): string {
  const credentials = `${email}:${apiToken}`;
  if (typeof btoa === 'function') {
    return btoa(credentials);
  }

  if (typeof (globalThis as any).Buffer !== 'undefined') {
    return (globalThis as any).Buffer.from(credentials).toString('base64');
  }

  throw new Error('Unable to encode Atlassian credentials');
}

export async function readJsonSafe(response: Response): Promise<any> {
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    return response.json();
  }

  return { rawText: await response.text() };
}
