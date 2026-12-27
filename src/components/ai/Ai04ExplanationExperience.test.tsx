import React from 'react';
import { describe,it,expect,vi } from 'vitest';
import { render,screen,fireEvent,within,act } from '@testing-library/react';
import { Ai04ExplanationExperience } from './Ai04ExplanationExperience';
import type { AiExplanationViewModel } from '../../ai/product/aiExplanationTypes';
import '../../i18n/i18n';
const result:AiExplanationViewModel={
  kind:'SUCCESS',requestId:'r',task:'CAREER_ANALYSIS',status:'PARTIAL',providerExecutionOutcome:'SUCCESS',evidenceResolutionOutcome:'PARTIAL',unresolvedEvidenceCount:0,
  conclusion:'Exact first paragraph.\n\nExact second paragraph.',supportingEvidence:[{evidence:{id:'e',source:'CAREER',effect:'SUPPORT',strength:'STRONG',statement:'Canonical supporting statement.'},role:'SUPPORTING',referenceId:'e',referenceNamespace:'OCCURRENCE_ID',ownerDomains:['CAREER']}],challengingEvidence:[],unresolvedQuestions:[],warnings:[],triggeredRuleIds:[],providerId:'local',providerName:'Local',providerKind:'LOCAL_RULES',routingMode:'LOCAL_ONLY',fallbackUsed:false,selectionReason:'ONLY_ELIGIBLE_PROVIDER',generatedAt:'2026-01-01T00:00:00Z',claimValidation:{mode:'ENFORCE',outcome:'PARTIAL',acceptedCount:1,rejectedCount:1,diagnostics:[]}
};
describe('Ai04ExplanationExperience',()=>{
  it('switches exact text using accessible pressed state',()=>{
    render(<Ai04ExplanationExperience result={{...result,status:'SUCCESS',conclusion:'Exact first paragraph.\n\nExact second paragraph qualifies the first.'}}/>);
    expect(screen.getByText('Exact first paragraph.')).toBeInTheDocument();
    expect(screen.getByText('Summary only — additional details are available')).toBeInTheDocument();
    expect(screen.queryByText(/Exact second paragraph/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Complete'}));
    expect(screen.getByRole('button',{name:'Complete'})).toHaveAttribute('aria-pressed','true');
    expect(screen.getByText(/Exact second paragraph qualifies the first/)).toBeInTheDocument();
    expect(screen.queryByText('Summary only — additional details are available')).not.toBeInTheDocument();
    expect(screen.getByText('Claims partially validated')).toBeInTheDocument();
  });
  it('defaults PARTIAL results to complete detail',()=>{
    render(<Ai04ExplanationExperience result={result}/>);
    expect(screen.getByRole('button',{name:'Complete'})).toHaveAttribute('aria-pressed','true');
    expect(screen.getByText(/Exact second paragraph/)).toBeInTheDocument();
    expect(screen.queryByText('Summary only — additional details are available')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Concise'}));
    expect(screen.getByText('Summary only — additional details are available')).toBeInTheDocument();
  });
  it('defaults mixed evidence to complete even for SUCCESS',()=>{
    const supporting=result.supportingEvidence[0];
    render(<Ai04ExplanationExperience result={{...result,status:'SUCCESS',challengingEvidence:[{...supporting,role:'CHALLENGING',evidence:{...supporting.evidence,effect:'CHALLENGE'}}]}}/>);
    expect(screen.getByRole('button',{name:'Complete'})).toHaveAttribute('aria-pressed','true');
    expect(screen.getByText(/Exact second paragraph/)).toBeInTheDocument();
  });
  it('hides feedback controls and acknowledgment without a sink',()=>{
    render(<Ai04ExplanationExperience result={result}/>);
    expect(screen.queryByRole('button',{name:'Helpful'})).not.toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Not helpful'})).not.toBeInTheDocument();
    expect(screen.queryByText('Thank you for your feedback.')).not.toBeInTheDocument();
  });
  it('allows retry after a throwing sink without acknowledging failure',async()=>{
    const sink=vi.fn().mockImplementationOnce(()=>{throw new Error('sink failure');});
    render(<Ai04ExplanationExperience result={result} feedbackSink={sink}/>);
    fireEvent.click(screen.getByRole('button',{name:'Helpful'}));
    expect(screen.getByRole('button',{name:'Helpful'})).not.toBeDisabled();
    expect(screen.getByRole('button',{name:'Not helpful'})).not.toBeDisabled();
    expect(screen.queryByText('Thank you for your feedback.')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Feedback could not be submitted. Please try again.');
    fireEvent.click(screen.getByRole('button',{name:'Not helpful'}));
    expect(sink).toHaveBeenCalledTimes(2);
    expect(await screen.findByText('Thank you for your feedback.')).toBeInTheDocument();
    expect(screen.getByRole('button',{name:'Helpful'})).toBeDisabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
  it('shows failure alert and re-enables buttons when sink rejects',async()=>{
    const sink=vi.fn().mockRejectedValue(new Error('sink failure'));
    render(<Ai04ExplanationExperience result={result} feedbackSink={sink}/>);
    fireEvent.click(screen.getByRole('button',{name:'Helpful'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('Feedback could not be submitted. Please try again.');
    expect(screen.queryByText('Thank you for your feedback.')).not.toBeInTheDocument();
    expect(screen.getByRole('button',{name:'Helpful'})).not.toBeDisabled();
    expect(screen.getByRole('button',{name:'Not helpful'})).not.toBeDisabled();
    fireEvent.click(screen.getByRole('button',{name:'Helpful'}));
    expect(sink).toHaveBeenCalledTimes(2);
  });
  it('disables feedback buttons while an async submission is pending',async()=>{
    let resolve!:()=>void;
    const sink=vi.fn().mockImplementation(()=>new Promise<void>(r=>{resolve=r;}));
    render(<Ai04ExplanationExperience result={result} feedbackSink={sink}/>);
    fireEvent.click(screen.getByRole('button',{name:'Helpful'}));
    expect(screen.getByRole('button',{name:'Helpful'})).toBeDisabled();
    expect(screen.getByRole('button',{name:'Not helpful'})).toBeDisabled();
    expect(screen.queryByText('Thank you for your feedback.')).not.toBeInTheDocument();
    await act(async()=>{resolve();});
    expect(screen.getByText('Thank you for your feedback.')).toBeInTheDocument();
    expect(screen.getByRole('button',{name:'Helpful'})).toBeDisabled();
  });
  it('shows thanks only after an async sink resolves',async()=>{
    let resolve!:()=>void;
    const sink=vi.fn().mockImplementation(()=>new Promise<void>(r=>{resolve=r;}));
    render(<Ai04ExplanationExperience result={result} feedbackSink={sink}/>);
    fireEvent.click(screen.getByRole('button',{name:'Not helpful'}));
    expect(screen.queryByText('Thank you for your feedback.')).not.toBeInTheDocument();
    expect(screen.getByRole('button',{name:'Not helpful'})).toBeDisabled();
    await act(async()=>{resolve();});
    expect(await screen.findByText('Thank you for your feedback.')).toBeInTheDocument();
    expect(sink).toHaveBeenCalledTimes(1);
    expect(sink.mock.calls[0][0].rating).toBe('NOT_HELPFUL');
  });
  it('uses unique evidence disclosure IDs and renders original evidence',()=>{
    render(<><Ai04ExplanationExperience result={result}/><Ai04ExplanationExperience result={result}/></>);
    const cards=screen.getAllByTestId('ai04-explanation-experience');
    const first=within(cards[0]).getByRole('button',{name:/show evidence/i});
    const second=within(cards[1]).getByRole('button',{name:/show evidence/i});
    expect(first.getAttribute('aria-controls')).not.toBe(second.getAttribute('aria-controls'));
    fireEvent.click(first);
    expect(first).toHaveAttribute('aria-expanded','true');
    expect(within(cards[0]).getByText('Canonical supporting statement.')).toBeInTheDocument();
    expect(within(cards[1]).queryByText('Canonical supporting statement.')).not.toBeInTheDocument();
    fireEvent.click(first);
    expect(first).toHaveAttribute('aria-expanded','false');
  });
  it('submits feedback once and resets when request key changes',()=>{
    const sink=vi.fn();
    const {rerender}=render(<Ai04ExplanationExperience key="r" result={result} feedbackSink={sink}/>);
    fireEvent.click(screen.getByRole('button',{name:'Helpful'}));
    fireEvent.click(screen.getByRole('button',{name:'Not helpful'}));
    expect(sink).toHaveBeenCalledTimes(1);
    expect(sink.mock.calls[0][0]).not.toHaveProperty('requestId');
    rerender(<Ai04ExplanationExperience key="r2" result={{...result,requestId:'r2'}} feedbackSink={sink}/>);
    expect(screen.getByRole('button',{name:'Helpful'})).not.toBeDisabled();
  });
});
