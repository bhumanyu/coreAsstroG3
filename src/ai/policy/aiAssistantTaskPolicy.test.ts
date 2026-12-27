import { describe, expect, it } from 'vitest';
import {
  resolveExecutionPolicy,
  type AiAssistantDeploymentCapabilities
} from './aiAssistantTaskPolicy';

const supported: AiAssistantDeploymentCapabilities = { supportsAi02ClaimValidation: true };

describe('resolveExecutionPolicy', () => {
  it.each([
    ['CAREER_ANALYSIS', 'ENFORCE'],
    ['WEALTH_ANALYSIS', 'ENFORCE'],
    ['CHART_SYNTHESIS', 'ENFORCE'],
    ['LIFE_ANALYSIS_EXPLANATION', 'ENFORCE'],
    ['DASHA_ANALYSIS', 'LOCAL_LEGACY'],
    ['LIFE_THEME_ANALYSIS', 'LOCAL_LEGACY'],
    ['SELECTED_PERIOD_ANALYSIS', 'LOCAL_LEGACY'],
    ['GENERAL_QUERY', 'LOCAL_LEGACY']
  ] as const)('resolves %s to %s', (task, mode) => {
    const policy = resolveExecutionPolicy(task, 'AUTO', supported);
    expect(policy.mode).toBe(mode);
    expect(policy.claimValidationMode).toBe(mode === 'ENFORCE' ? 'ENFORCE' : 'OFF');
  });

  it('does not let caller preferences override the task policy', () => {
    const enforced = resolveExecutionPolicy('CAREER_ANALYSIS', 'OFF', supported, {
      ruleVersion: 'recorded-rules',
      interpretationPolicyVersion: 'recorded-policy'
    });
    const legacy = resolveExecutionPolicy('GENERAL_QUERY', 'ENFORCE', supported);

    expect(enforced.claimValidationMode).toBe('ENFORCE');
    expect(enforced.explanationContextOptions).toEqual({
      ruleVersion: 'recorded-rules',
      interpretationPolicyVersion: 'recorded-policy'
    });
    expect(legacy.claimValidationMode).toBe('OFF');
  });

  it('does not supply explanation context options without recorded provenance', () => {
    const policy = resolveExecutionPolicy('CHART_SYNTHESIS', 'AUTO', supported);

    expect(policy.provenanceAvailable).toBe(false);
    expect(policy.explanationContextOptions).toBeUndefined();
  });

  it('keeps enforced tasks marked enforced when deployment support is absent', () => {
    const policy = resolveExecutionPolicy(
      'CHART_SYNTHESIS',
      'OFF',
      { supportsAi02ClaimValidation: false }
    );

    expect(policy.claimValidationMode).toBe('ENFORCE');
    expect(policy.enforcementAvailable).toBe(false);
  });
});
