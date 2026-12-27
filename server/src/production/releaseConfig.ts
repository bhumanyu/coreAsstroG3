import type { ServerConfig } from '../config/serverConfig';
import { AI05F_MODEL } from '../ai/providerContract';
import { MAX_ESTIMATED_COST } from '../ai/openAiResponses';
import { DEFAULT_GOVERNANCE_POLICY, validateGovernancePolicy } from '../governance/governancePolicy';

/** A release acknowledgement is not a certificate. Actual staging evidence is
 * collected separately. Never accept the acknowledgement from HTTP input. */
export function resolveReleaseConfig(config:ServerConfig, env:NodeJS.ProcessEnv) {
  const productionApplication=config.NODE_ENV==='production' && config.COREASTRO_APPLICATION_AI_ENABLED;
  const raw=env.COREASTRO_GOVERNANCE_POLICY_JSON;
  if (productionApplication && !raw) throw new Error('Explicit production governance policy required');
  let policy;
  try {policy=validateGovernancePolicy(raw?JSON.parse(raw):DEFAULT_GOVERNANCE_POLICY);}
  catch {throw new Error('Invalid governance policy');}
  if (productionApplication) {
    if (!config.DB_TLS_REQUIRED || env.NODE_TLS_REJECT_UNAUTHORIZED==='0' || config.ALLOWED_ORIGINS.some(origin=>!origin.startsWith('https://')))
      throw new Error('Production application requires HTTPS origins and verified database TLS');
    if(config.SHUTDOWN_TIMEOUT_MS<=config.REQUEST_DEADLINE_MS)throw new Error('Shutdown window must outlive request deadline');
    if (policy.policy.leaseMs<=config.REQUEST_DEADLINE_MS)
      throw new Error('Governance lease must outlive request deadline');
    if (config.COREASTRO_REMOTE_AI_ENABLED && env.COREASTRO_REMOTE_APPROVED_REVISION!==config.COREASTRO_BUILD_REVISION)
      throw new Error('Explicit remote approval for producing build required');
  }
  if(config.COREASTRO_APPLICATION_AI_ENABLED && config.COREASTRO_REMOTE_AI_ENABLED &&
    (config.OPENAI_MODEL!==AI05F_MODEL || policy.policy.explanationCostMicrousd<MAX_ESTIMATED_COST ||
      policy.policy.leaseMs<=config.OPENAI_TIMEOUT_MS)) throw new Error('Invalid AI provider policy');
  return { ...policy, productionApplication };
}
