import { RemoteAiError } from './RemoteAiError';
import type {
  RemoteAiHttpRequest,
  RemoteAiHttpResponse,
  RemoteAiTransport
} from './remoteAiTypes';

export class FetchRemoteAiTransport implements RemoteAiTransport {
  async send(
    request: RemoteAiHttpRequest,
    timeoutMs: number,
    signal?: AbortSignal
  ): Promise<RemoteAiHttpResponse> {
    if (timeoutMs <= 0) {
      throw new RemoteAiError(
        'INVALID_CONFIGURATION',
        'Remote AI timeout must be greater than zero.'
      );
    }
    if (signal?.aborted) {
      throw signal.reason ?? new Error('Remote AI request was cancelled.');
    }

    let serializedBody: string;
    try {
      serializedBody = JSON.stringify(request.body);
    } catch {
      throw new RemoteAiError(
        'MAPPING_ERROR',
        'Remote AI request body could not be serialized.'
      );
    }

    const controller = new AbortController();
    let timedOut = false;
    const abortFromCaller = () => controller.abort(signal?.reason);
    if (signal?.aborted) {
      abortFromCaller();
    } else {
      signal?.addEventListener('abort', abortFromCaller, { once: true });
    }
    const timeoutHandle = setTimeout(() => {
      timedOut = true;
      controller.abort(new Error('Remote AI request timed out.'));
    }, timeoutMs);

    try {
      const response = await fetch(request.url, {
        method: request.method,
        headers: request.headers,
        body: serializedBody,
        signal: controller.signal
      });

      const headers: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        headers[key] = value;
      });

      if (response.status < 200 || response.status >= 300) {
        return Object.freeze({
          status: response.status,
          headers: Object.freeze({
            ...headers
          }),
          body: undefined
        });
      }

      let body: unknown;
      const contentType = response.headers.get('content-type') ?? '';

      if (contentType.includes('application/json')) {
        try {
          body = await response.json();
        } catch (error) {
          throw new RemoteAiError(
            'INVALID_RESPONSE',
            'Remote AI provider returned invalid JSON.',
            {
              cause: error
            }
          );
        }
      } else {
        body = await response.text();
      }

      return Object.freeze({
        status: response.status,
        headers: Object.freeze({
          ...headers
        }),
        body
      });
    } catch (error) {
      if (error instanceof RemoteAiError) {
        throw error;
      }

      if (signal?.aborted) {
        throw signal.reason ?? error;
      }

      if (timedOut) {
        throw new RemoteAiError(
          'TIMEOUT',
          `Remote AI request timed out after ${timeoutMs}ms.`
        );
      }

      if (
        (error instanceof DOMException && error.name === 'AbortError') ||
        (error instanceof Error && error.name === 'AbortError')
      ) {
        throw new RemoteAiError(
          'TIMEOUT',
          'Remote AI request was cancelled.'
        );
      }

      throw new RemoteAiError(
        'NETWORK_ERROR',
        'Remote AI provider network request failed.',
        {
          cause: error
        }
      );
    } finally {
      clearTimeout(timeoutHandle);
      signal?.removeEventListener('abort', abortFromCaller);
    }
  }
}
