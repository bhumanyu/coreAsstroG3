
import { z } from 'zod';
import {
  APPLICATION_CONSENT_VERSION,
  OLLAMA_APPLICATION_CONSENT_VERSION,
} from '../../../src/ai/application/applicationContract';
import type { Pool } from 'pg';
import type { Principal } from '../auth/identityRepository';
import { createTrustedAnalysisService } from '../analysis/trustedAnalysisService';
import { isRevisionId } from '../analysis/trustedSnapshot';
import {
  createGovernanceService,
  type GovernanceService,
  type FinishOutcome,
  type ProviderSettlement,
} from '../governance/governanceService';
import { validateGovernancePolicy } from '../governance/governancePolicy';
import type { ServerConfig } from '../config/serverConfig';
import { isAi03Task, type Ai03Task } from '../../../src/ai/types/ai03Task';
import { buildProductAiContext } from '../../../src/ai/context/aiContextFactory';
import { buildSelectedExplanationContext } from '../../../src/ai/selection/buildSelectedExplanationContext';
import { createAiRequest } from '../../../src/ai/api/createAiRequest';
import { mapAi03ClaimResponse } from '../../../src/ai/providers/openai/mapAi03ClaimResponse';
import type { Ai02ClaimSubmission } from '../../../src/ai/validation/ai02ClaimTypes';
import { mapAi02Result } from '../../../src/ai/product/aiExplanationService';
import type { AiExplanationViewModel } from '../../../src/ai/product/aiExplanationTypes';
import { AI_ASSISTANT_INTERPRETATION_POLICY_VERSION } from '../../../src/ai/policy/aiAssistantTaskPolicy';
import { buildClaimCatalog } from './claimCatalog';
import {
  createOpenAiResponses,
  ProviderFailure,
  AI05F_MODEL,
  AI05F_PROMPT_VERSION,
  MAX_ESTIMATED_COST,
} from './openAiResponses';
import { createOllamaDevelopmentProvider } from './ollamaDevelopment';
import { logOllamaDiagnostic } from '../observability/logger';

const inputSchema = z.object({
  analysisId: z.string().refine(isRevisionId),
  revisionId: z.string().refine(isRevisionId),
  snapshotHash: z.string().regex(/^[0-9a-f]{64}$/),
  task: z.custom<Ai03Task>(isAi03Task),
  requestId: z.string().refine(isRevisionId),
  consentVersion: z.enum([
    APPLICATION_CONSENT_VERSION,
    OLLAMA_APPLICATION_CONSENT_VERSION,
  ]),
}).strict();

type Failure =
  | 'INVALID_REQUEST'
  | 'UNAVAILABLE'
  | 'LIMIT'
  | 'HALTED'
  | 'DUPLICATE'
  | 'REJECTED'
  | 'FAILED'
  | 'CANCELLED';

export type RealExplanationResult =
  | { ok: false; reason: Failure }
  | {
    ok: true;
    result: AiExplanationViewModel;
    provenance: {
      analysisId: string;
      revisionId: string;
      snapshotHash: string;
      asOf: string;
      buildRevision: string;
      catalogOmitted: number;
    };
  };

type Trusted = Pick<
  ReturnType<typeof createTrustedAnalysisService>,
  'loadAuthorized' | 'recheckAuthorization'
>;

type Governance = Pick<
  GovernanceService,
  'reserve' | 'isActive' | 'finish'
>;

type Provider =
  | ReturnType<typeof createOpenAiResponses>
  | ReturnType<typeof createOllamaDevelopmentProvider>;

class AccessLost extends Error { }

/** Internal only. A future authenticated route must supply the verified principal,
 * server-generated requestId, explicit consent, and request abort signal. */
export function createRealExplanationService(
  trusted: Trusted,
  governance: Governance,
  provider: Provider,
) {
  return {
    async execute(
      principal: Principal | null,
      input: unknown,
      signal?: AbortSignal,
    ): Promise<RealExplanationResult> {
      const fail = (reason: Failure): RealExplanationResult => ({
        ok: false,
        reason,
      });

      if (!principal) return fail('UNAVAILABLE');

      const parsed = inputSchema.safeParse(input);
      if (!parsed.success) return fail('INVALID_REQUEST');

      const { requestId, ...operation } = parsed.data;
      const p = { ...principal };

      if (signal?.aborted) return fail('CANCELLED');

      const dev = 'identity' in provider ? provider.identity : undefined;

      const expectedConsentVersion = dev
        ? OLLAMA_APPLICATION_CONSENT_VERSION
        : APPLICATION_CONSENT_VERSION;

      if (operation.consentVersion !== expectedConsentVersion) {
        return fail('INVALID_REQUEST');
      }

      let admission;

      try {
        admission = await governance.reserve(
          p,
          {
            kind: 'EXPLANATION',
            ...operation,
            providerTarget: dev ? 'ollama-dev' : 'openai',
          },
          requestId,
          signal,
        );
      } catch {
        return fail(signal?.aborted ? 'CANCELLED' : 'FAILED');
      }

      if (!admission.ok) return fail(admission.reason);

      const lease = admission.lease;

      const deadline = AbortSignal.timeout(
        Math.max(1, Math.min(300000, lease.expiresAtMs - Date.now())),
      );

      const activeSignal = signal
        ? AbortSignal.any([signal, deadline])
        : deadline;

      const check = async (s: AbortSignal) => {
        s.throwIfAborted();

        if (!await governance.isActive(lease, s)) {
          throw new AccessLost();
        }

        if (!await trusted.recheckAuthorization(
          p,
          operation.analysisId,
          operation.revisionId,
          operation.snapshotHash,
          s,
        )) {
          throw new AccessLost();
        }

        s.throwIfAborted();
      };

      let details: ProviderSettlement | undefined;
      let cost: number | undefined;

      let outcome: FinishOutcome = 'FAILED';
      let answer: RealExplanationResult = fail('FAILED');

      try {
        if (lease.reservedCostMicrousd < MAX_ESTIMATED_COST) {
          throw new Error('Insufficient provider reservation');
        }

        await check(activeSignal);

        const loaded = await trusted.loadAuthorized(
          p,
          operation.analysisId,
          operation.revisionId,
          activeSignal,
        );

        if (!loaded || loaded.hash !== operation.snapshotHash) {
          throw new AccessLost();
        }

        const snap = loaded.snapshot;

        if (
          snap.configuration.interpretationPolicyVersion !==
          AI_ASSISTANT_INTERPRETATION_POLICY_VERSION
        ) {
          throw new AccessLost();
        }

        const d = snap.data;

        const context = buildProductAiContext(d.horoscope, {
          domainInterpretations: d.domainInterpretations,
          lifeAnalysis: d.lifeAnalysis,
          temporalState: d.temporalState,
        });

        const selectedGraph = buildSelectedExplanationContext(
          context,
          operation.task,
          {
            ruleVersion: d.ruleVersion,
            interpretationPolicyVersion: d.interpretationPolicyVersion,
          },
        );
        // Provider-neutral, allowlisted selection telemetry. Never log producer
        // objects, evidence IDs, statements, chart data or raw diagnostic details.
        const safeCode = (code: string) =>
          /^[A-Z][A-Z0-9_]{0,79}$/.test(code) ? code : 'UNKNOWN_CODE';
        const countReasons = (reasons: readonly string[]) => {
          const counts: Record<string, number> = Object.create(null);
          for (const reason of reasons) {
            const code = safeCode(reason);
            counts[code] = (counts[code] ?? 0) + 1;
          }
          return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
        };
        process.stdout.write(JSON.stringify({
          requestId,
          event: 'explanation_selection_completed',
          outcome: selectedGraph.selection.outcome,
          selectionDiagnosticCodes: [...new Set(selectedGraph.selection.diagnostics.map(
            d => safeCode(d.code),
          ))].sort(),
          adapterDiagnosticCodes: [...new Set(selectedGraph.adapterDiagnostics.map(
            d => safeCode(d.code),
          ))].sort(),
          omissionReasons: countReasons(selectedGraph.selection.omissions.map(
            omission => omission.reason,
          )),
        }) + '\n');
        if (selectedGraph.outcome === 'INSUFFICIENT') {
          outcome = 'REJECTED';
          answer = fail('REJECTED');
        } else {
        const graph = selectedGraph.explanationContext;
        const catalog = buildClaimCatalog(graph);

        // Ollama-only safe catalog diagnostics.
        if (dev) {
          logOllamaDiagnostic({
            requestId,
            event: 'ollama_catalog_ready',
            catalogBytes: Buffer.byteLength(catalog.input),
            choiceCount: catalog.size,
            omittedCount: catalog.omitted,
          });
        }

        if (catalog.completeness === 'INSUFFICIENT' || catalog.size === 0 || catalog.canonicalOmitted) {
          outcome = 'REJECTED';
          answer = fail('REJECTED');
        } else {
          const promptVersion =
            dev?.promptVersion ?? AI05F_PROMPT_VERSION;

          const request = createAiRequest(
            operation.task,
            context,
            'STRUCTURED',
            requestId,
            undefined,
            promptVersion,
            graph,
            'AI-02-v1',
          );

          // Pass request ID only as optional diagnostic context.
          // OpenAI ignores this argument.
          const remote = await provider.select(
            catalog.input,
            check,
            activeSignal,
            dev ? { requestId } : undefined,
          );

          cost = remote.cost;

          details = {
            usage: remote.usage,
            contractViolation: remote.contractViolation,
          };

          if (remote.contractViolation) {
            throw new ProviderFailure(false, true);
          }

          // A cost-only overrun is not a protocol violation.
          if (cost > lease.reservedCostMicrousd) {
            throw new ProviderFailure(false);
          }

          try {
            // Both providers must pass the same strict AI-03 structure
            // and AI-02 evidence validation.
            const response = mapAi03ClaimResponse(
              request,
              {
                status: 200,
                headers: {},
                body: remote.body,
              },
              dev?.model ?? AI05F_MODEL,
            );

            const selection = catalog.translate(
              response.structuredOutput as Ai02ClaimSubmission,
            );

            const mapped = mapAi02Result(
              {
                requestId,
                providerId: dev?.id ?? 'openai',
                providerName: dev?.name ?? 'OpenAI',
                providerKind: 'REMOTE_LLM',
                providerVersion: dev?.model ?? AI05F_MODEL,
                routingMode: 'REMOTE_ONLY',
                fallbackUsed: false,
                selectionReason: 'PREFERRED_PROVIDER',
                candidates: [],
                response: {
                  ...response,
                  metadata: dev
                    ? {
                      ...response.metadata,
                      provider: 'ollama',
                      model: dev.model,
                    }
                    : response.metadata,
                  structuredOutput: selection,
                },
              },
              context,
              graph,
              operation.task,
              promptVersion,
            );

            if (
              mapped.kind !== 'SUCCESS' ||
              mapped.claimValidation?.outcome !== 'PASS' ||
              mapped.claimValidation.rejectedCount !== 0 ||
              mapped.claimValidation.acceptedCount < 1
            ) {
              throw new Error('Invalid grounded response');
            }

            const result: AiExplanationViewModel =
              catalog.completeness === 'PARTIAL' || snap.status === 'PARTIAL'
                ? Object.freeze({
                  ...mapped,
                  status: 'PARTIAL',
                  warnings: Object.freeze([
                    ...mapped.warnings,
                    'Engine snapshot or bounded evidence selection is partial.',
                  ]),
                })
                : mapped;

            answer = {
              ok: true,
              result,
              provenance: {
                analysisId: operation.analysisId,
                revisionId: operation.revisionId,
                snapshotHash: loaded.hash,
                asOf: snap.metadata.asOf,
                buildRevision: snap.configuration.buildRevision,
                catalogOmitted: catalog.omitted,
              },
            };

            outcome = 'SUCCEEDED';
          } catch {
            outcome = 'REJECTED';
            answer = fail('REJECTED');
          }

          if (outcome === 'SUCCEEDED') {
            await check(activeSignal);
          }
        }
        }
      } catch (e) {
        if (e instanceof ProviderFailure) {
          details = {
            ...details,
            holdUntilExpiry: e.uncertain,
            contractViolation:
              e.contractViolation || details?.contractViolation,
          };
        }

        outcome = activeSignal.aborted ? 'CANCELLED' : 'FAILED';

        answer = fail(
          activeSignal.aborted
            ? 'CANCELLED'
            : e instanceof AccessLost
              ? 'UNAVAILABLE'
              : 'FAILED',
        );
      }

      try {
        const settled = await governance.finish(
          lease,
          outcome,
          cost,
          details,
        );

        // Ollama-only settlement diagnostics.
        if (dev) {
          logOllamaDiagnostic({
            requestId,
            event: 'ollama_settlement_completed',
            outcome: settled.outcome,
            holdUntilExpiry: details?.holdUntilExpiry ?? false,
          });
        }

        if (!settled.newlySettled) return fail('DUPLICATE');

        if (
          settled.outcome === 'HALTED' ||
          settled.outcome === 'COST_OVERRUN' ||
          settled.outcome === 'PROVIDER_CONTRACT_VIOLATION'
        ) {
          return fail('HALTED');
        }

        if (
          settled.outcome === 'ACCESS_REVOKED' ||
          settled.outcome === 'EXPIRED'
        ) {
          return fail('UNAVAILABLE');
        }

        if (answer.ok) {
          if (settled.outcome !== 'SUCCEEDED') {
            return fail('FAILED');
          }

          if (!await trusted.recheckAuthorization(
            p,
            operation.analysisId,
            operation.revisionId,
            operation.snapshotHash,
            activeSignal,
          )) {
            return fail('UNAVAILABLE');
          }

          activeSignal.throwIfAborted();
        }

        return answer;
      } catch {
        return fail(activeSignal.aborted ? 'CANCELLED' : 'FAILED');
      }
    },
  };
}

/** AI-05G may mount this composition; AI-05F deliberately exposes no HTTP endpoint. */
export function createAi05fComposition(
  config: ServerConfig,
  pool: Pool,
  buildRevision: string,
  policy: unknown,
  fetcher: typeof fetch = fetch,
) {
  if (!config.COREASTRO_REMOTE_AI_ENABLED) return null;

  if (config.OPENAI_MODEL !== AI05F_MODEL || !config.OPENAI_API_KEY) {
    throw new Error('AI-05F requires the certified model and server key');
  }

  const validated = validateGovernancePolicy(policy).policy;

  if (
    validated.explanationCostMicrousd < MAX_ESTIMATED_COST ||
    validated.leaseMs <= config.OPENAI_TIMEOUT_MS
  ) {
    throw new Error('AI-05F governance policy insufficient');
  }

  return createRealExplanationService(
    createTrustedAnalysisService(pool, buildRevision),
    createGovernanceService(pool, validated),
    createOpenAiResponses(
      config.OPENAI_API_KEY,
      config.OPENAI_TIMEOUT_MS,
      fetcher,
    ),
  );
}

/** Explicitly opt-in, development-only composition. Reuses authenticated routes,
 * trusted snapshots, governance leases and AI-02 validation; never enables OpenAI remotely. */
export function createOllamaDevComposition(
  config: ServerConfig,
  pool: Pool,
  buildRevision: string,
  policy: unknown,
  fetcher: typeof fetch = fetch,
) {
  if (!config.COREASTRO_DEV_OLLAMA_ENABLED) return null;

  if (
    config.NODE_ENV !== 'development' ||
    config.COREASTRO_REMOTE_AI_ENABLED
  ) {
    throw new Error('Ollama is restricted to local development');
  }

  const validated = validateGovernancePolicy(policy).policy;

  if (
    validated.explanationCostMicrousd < MAX_ESTIMATED_COST ||
    validated.leaseMs <= config.COREASTRO_DEV_OLLAMA_TIMEOUT_MS
  ) {
    throw new Error('Ollama development governance policy insufficient');
  }

  return createRealExplanationService(
    createTrustedAnalysisService(pool, buildRevision),
    createGovernanceService(pool, validated),
    createOllamaDevelopmentProvider(
      config.COREASTRO_DEV_OLLAMA_MODEL,
      config.COREASTRO_DEV_OLLAMA_TIMEOUT_MS,
      fetcher,
    ),
  );
}
