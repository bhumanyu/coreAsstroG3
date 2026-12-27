// Schema-bound certified model/pricing pair. Migration 008 contains the same
// literal values so historical settlements stay interpretable. Never edit an
// applied migration; any new model or pricing version needs an additive
// migration preserving the prior pair and a coordinated certification rollout.
export const AI05F_MODEL = 'gpt-6-luna';
export const AI05F_PRICING_VERSION = 'AI-05F-luna-ceiling-v1';
