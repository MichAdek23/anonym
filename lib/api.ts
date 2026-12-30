import { fetch } from 'expo/fetch';
import { API_URL } from './config';

export class ApiError extends Error {
  constructor(
    /** 0 when the server couldn't be reached. */
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }

  /** Worth trying again unchanged: offline, overloaded, or a server hiccup. */
  get isTemporary() {
    return this.status === 0 || this.status === 429 || this.status >= 500;
  }
}

export interface WireRoom {
  id: string;
  kind: 'group' | 'dm';
  seq: number;
  count: number;
  link: string | null;
  creator: string;
  createdAt: string;
  expiresAt: string;
}

export interface WireMessage {
  id: string;
  seq: number;
  place: number;
  sender: string;
  body: string;
  file: { id: string; chunks: number } | null;
  reactions: Record<string, string>;
  createdAt: string;
}

export interface WireLink {
  id: string;
  name: string | null;
  hours: number;
  active: boolean;
  createdAt: string;
  expiresAt: string;
}

interface RequestOptions {
  method?: string;
  token?: string;
  body?: object;
  bytes?: Uint8Array;
  signal?: AbortSignal;
  timeout?: number;
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  const {
    method = 'GET',
    token,
    body,
    bytes,
    signal,
    timeout = 15_000,
  } = options;
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, timeout);
  signal?.addEventListener('abort', abort);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        ...(token && { 'x-member-token': token }),
        ...(body && { 'content-type': 'application/json' }),
        ...(bytes && { 'content-type': 'application/octet-stream' }),
      },
      body: (bytes as BodyInit | undefined) ?? (body && JSON.stringify(body)),
    });
    if (response.ok) return response;
    const problem = await response.json().catch(() => null);
    throw new ApiError(
      response.status,
      problem?.error ?? 'server',
      problem?.message ?? 'Something went wrong. Please try again.',
    );
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      0,
      'offline',
      'Can’t reach Manonym. Check your connection.',
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

export async function api<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const response = await send(path, options);
  return response.json().catch(() => {
    // For example a web page answering instead of the API.
    throw new ApiError(
      502,
      'server',
      'Something went wrong. Please try again.',
    );
  });
}

export async function apiBytes(
  path: string,
  options: RequestOptions = {},
): Promise<Uint8Array> {
  const response = await send(path, options);
  return new Uint8Array(await response.arrayBuffer());
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : 'Something went wrong. Please try again.';
}
