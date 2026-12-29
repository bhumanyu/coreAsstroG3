
// Allowlist rather than attempting to recognize secrets embedded in arbitrary strings.

export interface SafeLogFields {
  requestId: string;
  event: 'request_complete' | 'request_error';
  statusCode: number;
  durationMs?: number;
}

export function redactLogFields(fields: SafeLogFields): SafeLogFields {
  return {
    requestId: /^[0-9a-f-]{36}$/i.test(fields.requestId)
      ? fields.requestId
      : 'unknown',
    event: fields.event === 'request_complete'
      ? 'request_complete'
      : 'request_error',
    statusCode: Number.isInteger(fields.statusCode)
      ? fields.statusCode
      : 500,
    ...(typeof fields.durationMs === 'number' &&
      Number.isFinite(fields.durationMs)
      ? { durationMs: fields.durationMs }
      : {}),
  };
}

export type OllamaFailureType =
  | 'timeout'
  | 'outer_cancelled'
  | 'network_error'
  | 'http_error'
  | 'invalid_content_type'
  | 'response_read_error'
  | 'invalid_response_contract';

export type OllamaDiagnosticFields =
  | {
    requestId: string;
    event: 'ollama_catalog_ready';
    catalogBytes: number;
    choiceCount: number;
    omittedCount: number;
  }
  | {
    requestId: string;
    event: 'ollama_dispatch_started';
    requestBytes: number;
    timeoutMs: number;
  }
  | {
    requestId: string;
    event: 'ollama_response_received';
    statusCode: number;
    durationMs: number;
  }
  | {
    requestId: string;
    event: 'ollama_inference_completed';
    promptTokens: number;
    generatedTokens: number;
    totalDurationNs?: number;
    loadDurationNs?: number;
    promptEvalDurationNs?: number;
    evalDurationNs?: number;
  }
  | {
    requestId: string;
    event: 'ollama_provider_failed';
    failureType: OllamaFailureType;
    durationMs: number;
    statusCode?: number;
  }
  | {
    requestId: string;
    event: 'ollama_settlement_completed';
    outcome: string;
    holdUntilExpiry: boolean;
  };

function safeRequestId(value: string): string {
  return /^[0-9a-f-]{36}$/i.test(value) ? value : 'unknown';
}

function safeCount(value: number): number {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function safeDuration(value: number): number {
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

/**
 * Dedicated allowlisted diagnostics for the local Ollama development provider.
 * Never accepts prompts, chart data, response content, credentials or raw errors.
 */
export function redactOllamaDiagnosticFields(
  fields: OllamaDiagnosticFields,
): OllamaDiagnosticFields {
  const requestId = safeRequestId(fields.requestId);

  switch (fields.event) {
    case 'ollama_catalog_ready':
      return {
        requestId,
        event: fields.event,
        catalogBytes: safeCount(fields.catalogBytes),
        choiceCount: safeCount(fields.choiceCount),
        omittedCount: safeCount(fields.omittedCount),
      };

    case 'ollama_dispatch_started':
      return {
        requestId,
        event: fields.event,
        requestBytes: safeCount(fields.requestBytes),
        timeoutMs: safeCount(fields.timeoutMs),
      };

    case 'ollama_response_received':
      return {
        requestId,
        event: fields.event,
        statusCode: Number.isInteger(fields.statusCode)
          ? fields.statusCode
          : 500,
        durationMs: safeDuration(fields.durationMs),
      };

    case 'ollama_inference_completed':
      return {
        requestId,
        event: fields.event,
        promptTokens: safeCount(fields.promptTokens),
        generatedTokens: safeCount(fields.generatedTokens),
        ...(fields.totalDurationNs !== undefined
          ? { totalDurationNs: safeCount(fields.totalDurationNs) }
          : {}),
        ...(fields.loadDurationNs !== undefined
          ? { loadDurationNs: safeCount(fields.loadDurationNs) }
          : {}),
        ...(fields.promptEvalDurationNs !== undefined
          ? { promptEvalDurationNs: safeCount(fields.promptEvalDurationNs) }
          : {}),
        ...(fields.evalDurationNs !== undefined
          ? { evalDurationNs: safeCount(fields.evalDurationNs) }
          : {}),
      };

    case 'ollama_provider_failed':
      return {
        requestId,
        event: fields.event,
        failureType: fields.failureType,
        durationMs: safeDuration(fields.durationMs),
        ...(fields.statusCode !== undefined
          ? { statusCode: fields.statusCode }
          : {}),
      };

    case 'ollama_settlement_completed':
      return {
        requestId,
        event: fields.event,
        outcome: fields.outcome,
        holdUntilExpiry: fields.holdUntilExpiry,
      };
  }
}

export function logOllamaDiagnostic(fields: OllamaDiagnosticFields): void {
  process.stdout.write(
    JSON.stringify(redactOllamaDiagnosticFields(fields)) + '\n',
  );
}

export function logEvent(fields: SafeLogFields): void {
  process.stdout.write(JSON.stringify(redactLogFields(fields)) + '\n');
}
