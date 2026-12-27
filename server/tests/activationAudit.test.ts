import {describe,expect,it} from 'vitest';
import {parseAuditSelection} from '../src/activation/auditReport';
describe('LA-07 audit selection',()=>{
  it('accepts exactly one UUID v4 or UTC date',()=>{
    const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    expect(parseAuditSelection(['request',id])).toEqual({kind:'request',id});
    expect(parseAuditSelection(['day','2026-12-28'])).toEqual({kind:'day',day:'2026-12-28'});
  });
  it('rejects invalid input',()=>{
    for(const args of [[],['request','invalid'],['day','2026-02-30'],['day','2026-12-28;'],['day','2026-12-28','--apply'],['all','*']])
      expect(()=>parseAuditSelection(args)).toThrow();
  });
});
