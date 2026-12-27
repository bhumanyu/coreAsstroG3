import type { RemoteAiHttpRequest, RemoteAiHttpResponse, RemoteAiTransport } from '../providers/remote/remoteAiTypes';
import { RemoteAiError } from '../providers/remote/RemoteAiError';

export const AI03_ENDPOINT = 'https://api.openai.com/v1/responses';
export const AI03_MAX_REQUEST_BYTES = 96 * 1024;
export const AI03_MAX_RESPONSE_BYTES = 256 * 1024;
export const AI03_MAX_TIMEOUT_MS = 15000;

class Ai03BodyFormatError extends Error {}

/** Bounded stream reader shared with the inbound HTTP boundary. */
export async function readAi03BoundedBody(body: ReadableStream<Uint8Array> | null, limit: number, signal?: AbortSignal): Promise<string> {
  if (!body) throw new Ai03BodyFormatError('Missing body');
  const reader = body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const parts: string[] = [];
  let total = 0;
  let complete = false;
  const cancel = () => { void reader.cancel().catch(() => undefined); };
  signal?.addEventListener('abort', cancel, { once: true });
  try {
    if (signal?.aborted) throw new Error('Aborted');
    while (true) {
      const { done, value } = await reader.read();
      if (signal?.aborted) throw new Error('Aborted');
      if (done) { complete = true; break; }
      total += value.byteLength;
      if (total > limit) throw new Ai03BodyFormatError('Body limit exceeded');
      try { parts.push(decoder.decode(value, { stream: true })); }
      catch { throw new Ai03BodyFormatError('Invalid UTF-8'); }
    }
    try { parts.push(decoder.decode()); }
    catch { throw new Ai03BodyFormatError('Invalid UTF-8'); }
    return parts.join('');
  } finally {
    signal?.removeEventListener('abort', cancel);
    if (!complete) cancel();
    reader.releaseLock();
  }
}

export class Ai03BoundedTransport implements RemoteAiTransport {
  constructor(private readonly fetcher: typeof fetch = fetch) {}
  async send(request: RemoteAiHttpRequest, timeoutMs: number, signal?: AbortSignal): Promise<RemoteAiHttpResponse> {
    if (request.method !== 'POST' || request.url !== AI03_ENDPOINT) throw new RemoteAiError('INVALID_ENDPOINT', 'AI-03 endpoint denied.');
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0 || timeoutMs > AI03_MAX_TIMEOUT_MS) throw new RemoteAiError('INVALID_CONFIGURATION', 'AI-03 timeout invalid.');
    let payload: string;
    try {
      payload = JSON.stringify(request.body);
      if (typeof payload !== 'string' || new TextEncoder().encode(payload).length > AI03_MAX_REQUEST_BYTES) throw new Error();
    } catch { throw new RemoteAiError('INVALID_CONFIGURATION', 'AI-03 request invalid or too large.'); }
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(abort, timeoutMs);
    let detach: (() => void) | undefined;
    try {
      if (signal?.aborted) abort();
      if (controller.signal.aborted) throw new RemoteAiError('TIMEOUT', 'AI-03 request cancelled.');
      const aborted = new Promise<never>((_, reject) => {
        const listener = () => reject(new RemoteAiError('TIMEOUT', 'AI-03 request timed out or cancelled.'));
        controller.signal.addEventListener('abort', listener, { once: true });
        detach = () => controller.signal.removeEventListener('abort', listener);
      });
      const operation = async (): Promise<RemoteAiHttpResponse> => {
        const response = await this.fetcher(AI03_ENDPOINT, { method: 'POST', headers: request.headers, body: payload, redirect: 'error', signal: controller.signal, credentials: 'omit', cache: 'no-store' });
        if (controller.signal.aborted) { void response.body?.cancel().catch(() => undefined); throw new RemoteAiError('TIMEOUT', 'AI-03 request cancelled.'); }
        if (response.redirected || (response.status >= 300 && response.status < 400) || (response.url && response.url !== AI03_ENDPOINT)) {
          void response.body?.cancel().catch(() => undefined);
          throw new RemoteAiError('INVALID_ENDPOINT', 'AI-03 redirect denied.');
        }
        if (!response.ok) {
          void response.body?.cancel().catch(() => undefined);
          throw new RemoteAiError('HTTP_ERROR', 'AI-03 provider HTTP error.', { statusCode: response.status });
        }
        if (Number(response.headers.get('content-length')) > AI03_MAX_RESPONSE_BYTES || !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') ?? '')) {
          void response.body?.cancel().catch(() => undefined);
          throw new RemoteAiError('INVALID_RESPONSE', 'AI-03 response invalid.');
        }
        let text: string;
        try {
          text = await readAi03BoundedBody(response.body, AI03_MAX_RESPONSE_BYTES, controller.signal);
        } catch (error) {
          if (controller.signal.aborted) throw new RemoteAiError('TIMEOUT', 'AI-03 response read cancelled.');
          if (error instanceof Ai03BodyFormatError) throw new RemoteAiError('INVALID_RESPONSE', 'AI-03 response invalid or too large.');
          throw new RemoteAiError('NETWORK_ERROR', 'AI-03 response read failed.');
        }
        try {
          return { status: response.status, headers: {}, body: JSON.parse(text) };
        } catch { throw new RemoteAiError('INVALID_RESPONSE', 'AI-03 response JSON invalid.'); }
      };
      return await Promise.race([operation(), aborted]);
    } catch (error) {
      if (controller.signal.aborted) throw new RemoteAiError('TIMEOUT', 'AI-03 request timed out or cancelled.');
      if (error instanceof RemoteAiError) throw new RemoteAiError(error.code, 'AI-03 transport failed.', { statusCode: error.statusCode });
      throw new RemoteAiError('NETWORK_ERROR', 'AI-03 network request failed.');
    } finally {
      clearTimeout(timer); detach?.(); signal?.removeEventListener('abort', abort);
    }
  }
}
