import { describe,it,expect } from 'vitest';
import type { AiExplanationResult, AiExplanationViewModel } from '../product/aiExplanationTypes';
import { AI_UNGROUNDED_TEXT_WARNING } from '../product/aiExplanationTypes';
import { evaluateAi04Result } from './ai04Evaluation';
import { conciseExactExcerpt, createAi04Presentation, withAi04Preferences, getAi04TitleKey } from './ai04Presentation';
import { createAi04FeedbackEvent } from './ai04Feedback';

const base: AiExplanationViewModel = {
  kind:'SUCCESS',requestId:'PRIVATE_REQUEST',task:'CAREER_ANALYSIS',status:'SUCCESS',providerExecutionOutcome:'SUCCESS',evidenceResolutionOutcome:'SUCCESS',unresolvedEvidenceCount:0,
  conclusion:'First exact paragraph.\n\nPRIVATE_COMPLETE',supportingEvidence:[],challengingEvidence:[],unresolvedQuestions:[],warnings:[],triggeredRuleIds:[],
  providerId:'local',providerName:'Local',providerKind:'LOCAL_RULES',routingMode:'LOCAL_ONLY',fallbackUsed:false,selectionReason:'ONLY_ELIGIBLE_PROVIDER',generatedAt:'2026-01-01T00:00:00Z',
  claimValidation:{mode:'ENFORCE',outcome:'PASS',acceptedCount:1,rejectedCount:0,diagnostics:[]}
};
describe('AI-04 presentation and quality',()=>{
  it('uses an exact paragraph excerpt without rewriting',()=>{
    expect(conciseExactExcerpt('A\r\nB\r\n \r\nC')).toBe('A\r\nB');
    expect(conciseExactExcerpt('Only a paragraph.')).toBe('Only a paragraph.');
    const p=createAi04Presentation(base);
    expect(p.text).toBe('First exact paragraph.');
    expect(withAi04Preferences(p,{detail:'COMPLETE'}).text).toBe(base.conclusion);
    expect(p.preferences.detail).toBe('CONCISE');
    expect(getAi04TitleKey('CAREER_ANALYSIS')).toBe('ai04.tasks.career');
  });
  it('normalizes unavailable errors to ERROR',()=>{
    const error:AiExplanationResult={kind:'ERROR',status:'UNAVAILABLE',task:'CAREER_ANALYSIS',requestId:'e',message:'PRIVATE_ERROR',providerExecutionOutcome:'NOT_STARTED',evidenceResolutionOutcome:'NOT_AVAILABLE',unresolvedEvidenceCount:0,warnings:[]};
    expect(createAi04Presentation(error).outcome).toBe('ERROR');
    expect(evaluateAi04Result(error)).toMatchObject({displayOutcome:'ERROR',grounded:false});
  });
  it('reports partial claim and evidence counts and code-only diagnostics',()=>{
    const partial:AiExplanationViewModel={...base,status:'PARTIAL',unresolvedEvidenceCount:1,evidenceResolutionOutcome:'PARTIAL',claimValidation:{mode:'ENFORCE',outcome:'PARTIAL',acceptedCount:2,rejectedCount:1,diagnostics:[{reason:'INVENTED_ID',claimIndex:0}]},warnings:['PRIVATE_WARNING'],unresolvedQuestions:['PRIVATE_QUESTION']};
    const q=evaluateAi04Result(partial);
    expect(q).toMatchObject({displayOutcome:'PARTIAL',grounded:true,acceptedClaimCount:2,rejectedClaimCount:1,unresolvedEvidenceCount:1});
    expect(q.codes).toContain('INVENTED_ID');
    expect(JSON.stringify(q)).not.toContain('PRIVATE_');
  });
  it('does not claim grounding for legacy text-only or rejected claims',()=>{
    expect(evaluateAi04Result({...base,claimValidation:undefined,warnings:[AI_UNGROUNDED_TEXT_WARNING]}).grounded).toBe(false);
    expect(evaluateAi04Result({...base,claimValidation:{mode:'ENFORCE',outcome:'REJECT',acceptedCount:0,rejectedCount:1,diagnostics:[]}}).grounded).toBe(false);
  });
  it('allows only aggregate feedback fields',()=>{
    const event=createAi04FeedbackEvent(base,'HELPFUL');
    expect(Object.keys(event).sort()).toEqual(['version','rating','task','providerKind','displayOutcome','grounded','claimValidationOutcome'].sort());
    expect(JSON.stringify(event)).not.toContain('PRIVATE_');
  });
});
