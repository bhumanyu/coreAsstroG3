// Allowlist rather than attempting to recognize secrets embedded in arbitrary strings.
export interface SafeLogFields { requestId: string; event: 'request_complete' | 'request_error'; statusCode: number; durationMs?: number }
export function redactLogFields(fields: SafeLogFields): SafeLogFields {
  return {requestId: /^[0-9a-f-]{36}$/i.test(fields.requestId)?fields.requestId:'unknown',event:fields.event==='request_complete'?'request_complete':'request_error',statusCode:Number.isInteger(fields.statusCode)?fields.statusCode:500,...(typeof fields.durationMs==='number' && Number.isFinite(fields.durationMs)?{durationMs:fields.durationMs}:{})};
}
export function logEvent(fields: SafeLogFields): void { process.stdout.write(JSON.stringify(redactLogFields(fields))+'\n'); }
