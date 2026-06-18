import { ErrorEnvelope, ResponseEnvelope } from '../types';

export function jsonOk(data: unknown, meta?: Record<string, unknown>, init?: ResponseInit): Response {
  const body: ResponseEnvelope = { success: true, data };
  if (meta) {
    body.meta = meta;
  }
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
    ...init,
  });
}

export function jsonError(
  code: string,
  message: string,
  status = 400,
  details?: Record<string, unknown>
): Response {
  const body: ErrorEnvelope = {
    success: false,
    error: { code, message },
  };

  if (details) {
    body.error.details = details;
  }

  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}
