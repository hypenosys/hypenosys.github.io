import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { archivedHandoff,serialize } from '../handoff.mjs';
const cli=fileURLToPath(new URL('../handoff.mjs',import.meta.url));
test('archived handoffs use actual pinned snapshots and separate roles',()=>{
  const p=archivedHandoff('paco'),b=archivedHandoff('boinabot');
  for(const x of [p,b]){
    assert.equal(x.delivery,'repository-pull-not-delivered');
    assert.equal(x.live,null);assert.equal(x.taskBinding.state,'inventory-unverified');
    assert.equal(x.captures.core.relation,'unverified');assert.equal(x.captures.extended.relation,'unverified');
    assert.equal(x.pr,504);assert.equal(x.benchmark.enhanced.detected,54);assert.equal(x.benchmark.contracts.adversarial.passed,30);
    assert.ok(Object.values(x.authority).every(v=>v===false));assert.ok(x.lessons.every(v=>!Object.hasOwn(v,'guidance')));
    assert.ok(x.routing.reviewers.every(v=>v.assignment==='not-assigned'&&v.reviewState==='unverified'));
  }
  assert.ok(p.lessons.some(v=>v.id==='benchmark-ci-bypass'));assert.ok(!b.lessons.some(v=>v.id==='benchmark-ci-bypass'));
  assert.ok(b.lessons.some(v=>v.id==='benchmark-lockfiles'));
});
test('CLI deterministic and invalid recipient fails without producing data',()=>{
  for(const role of ['paco','boinabot']){
    assert.equal(execFileSync(process.execPath,[cli,role],{encoding:'utf8'}),serialize(role));
    assert.equal(serialize(role),serialize(role));
  }
  const bad=spawnSync(process.execPath,[cli,'unknown'],{encoding:'utf8'});
  assert.equal(bad.status,1);assert.equal(bad.stdout,'');
});
