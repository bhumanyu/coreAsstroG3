export {
  createServerAiComposition,
  serverAiConfigurationFromEnv
} from './serverAiComposition';

export type {
  ServerAiComposition,
  ServerAiConfiguration,
  ServerAiEnvironment,
  ServerAiRemoteStatus
} from './serverAiComposition';

// AI-03 host integration only. Do not expose the HTTP endpoint until every
// production gate in docs/ai/AI-03-PRODUCTION-READINESS.md is satisfied.
export { createAi03ServerComposition } from './createAi03ServerComposition';
export { executeAi03Explanation } from './ai03Execution';
export { handleAi03Http } from './ai03HttpHandler';
export type { Ai03ServerComposition } from './createAi03ServerComposition';
export type { Ai03Auth, Ai03AuthResult, Ai03Principal, Ai03StoredAnalysis, Ai03AnalysisLoader, Ai03Quota, Ai03ExecutionDependencies } from './ai03Execution';
export type { Ai03HttpDependencies } from './ai03HttpHandler';
