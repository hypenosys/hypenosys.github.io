import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildLedger,selectLessons} from '../core/learning.mjs';
const source=JSON.parse(readFileSync(new URL('../learning/sources.json',import.meta.url)));
test('real archived evidence produces six advisory lessons without incident claims',()=>{
  const ledger=buildLedger(source);
  assert.equal(ledger.sourceCount,4);assert.equal(ledger.lessons.length,6);
  assert.equal(ledger.lessons.filter(x=>x.kind==='benchmark').length,4);
  for(const x of ledger.lessons){
    assert.equal(x.status,'proposed');assert.equal(x.policyAuthorized,false);assert.equal(x.rootCause,'unverified');assert.equal(x.independentIncidents,null);
    assert.ok(x.evidence.length);
    if(x.kind==='observation'){assert.equal(x.distinctHeads,3);assert.equal(x.distinctPRs,1);assert.equal(x.recurrence,'repeated-across-revisions');}
  }
});
test('repeated ingestion is idempotent and source order does not change the ledger',()=>{
  const duplicate={schema:1,records:[...source.records,...source.records].reverse()};
  assert.deepEqual(buildLedger(duplicate),buildLedger(source));
});
test('same job with changed content is rejected rather than overwritten',()=>{
  const r=structuredClone(source.records[0]);r.completedAt='2026-12-01T00:00:00Z';
  assert.throws(()=>buildLedger({schema:1,records:[...source.records,r]}),/Conflicting evidence/);
});
test('wrong SHA, repo and inconsistent totals fail closed',()=>{
  for(const modify of [r=>r.head='a'.repeat(40),r=>r.repository='other/repo',r=>r.report.findingCount++]) {
    const s=structuredClone(source);modify(s.records[0]);assert.throws(()=>buildLedger(s));
  }
});
test('agent retrieval is contextual and bounded; no instructions from report text',()=>{
  const l=buildLedger(source);const result=selectLessons(l,{role:'boinabot',surface:'dependencies',limit:1});
  assert.equal(result.length,1);assert.equal(result[0].id,'benchmark-lockfiles');
  assert.equal(selectLessons(l,{role:'coordinator',surface:'dependencies'}).length,0);
  assert.throws(()=>selectLessons(l,{role:'unknown'}));assert.throws(()=>selectLessons(l,{limit:0}));
});
test('unknown observations remain in evidence sources, not invented lessons',()=>{
  const s=structuredClone(source);s.records[0].report.findings=[{rule:'unknown-rule',severity:'flag',count:1}];s.records[0].report.findingCount=1;
  const l=buildLedger(s);assert.equal(l.sourceCount,4);assert.ok(l.lessons.every(x=>x.evidence.every(e=>!e.signals.includes('unknown-rule'))));
});
test('no lesson becomes a policy even with multiple revisions',()=>{
  const l=buildLedger(source);assert.equal(l.automaticPromotion,false);assert.equal(l.mergeAuthorized,false);
  assert.ok(l.lessons.every(x=>!x.reviewAuthorityVerified&&!x.policyAuthorized));
});
