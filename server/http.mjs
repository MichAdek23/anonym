export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,PUT,PATCH,OPTIONS',
  'access-control-allow-headers': 'content-type,x-member-token',
  'access-control-max-age': '86400',
};

export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json',
      'cache-control': 'no-store',
      ...CORS,
      ...headers,
    },
  });
}

export function invalid(message) {
  return new HttpError(400, 'invalid', message);
}

/** Reads a body while enforcing the limit, whatever Content-Length claims. */
export async function readBytes(request, limit) {
  const tooLarge = () =>
    new HttpError(413, 'too_large', 'That is too large to send.');
  if (Number(request.headers.get('content-length')) > limit) throw tooLarge();
  if (!request.body) return Buffer.alloc(0);

  const parts = [];
  let size = 0;
  for await (const part of request.body) {
    size += part.length;
    if (size > limit) throw tooLarge();
    parts.push(part);
  }
  return Buffer.concat(parts);
}

export async function readJson(request, limit = 64 * 1024) {
  const bytes = await readBytes(request, limit);
  try {
    const value = JSON.parse(bytes.toString('utf8'));
    if (value && typeof value === 'object' && !Array.isArray(value))
      return value;
  } catch {
    // reported below
  }
  throw invalid('Expected a JSON object.');
}
