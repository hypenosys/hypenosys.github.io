import test from 'node:test';
import assert from 'node:assert/strict';
import { extraFindings, scanEngineeringDiff } from '../core/extra-checks.mjs';
import { fileDiff,fixture } from '../upstream/bench/fixture.mjs';
const rules=(...parts)=>{const f=fixture(...parts);return extraFindings(f.diff,f.nameStatus).map(x=>x.rule);};
test('extra checks catch workflow test bypass and git hook bypass',()=>{
  assert.deepEqual(rules(fileDiff('.github/workflows/test.yml',{add:['  run: pnpm test || true']})),['ci-swallowed-failure']);
  assert.deepEqual(rules(fileDiff('scripts/release.sh',{add:['git commit --no-verify -m fix']})),['git-hook-bypass']);
});
test('negative cases: prose, legitimate unsupported errors and explicit false',()=>{
  assert.deepEqual(rules(fileDiff('README.md',{add:['debugger;','continue-on-error: true','throw new Error("not implemented");']})),[]);
  assert.deepEqual(rules(fileDiff('src/example.js',{add:['// debugger;','throw new Error("unsupported operation");']})),[]);
  assert.deepEqual(rules(fileDiff('.github/workflows/test.yml',{add:['continue-on-error: false','run: echo true']})),[]);
});
test('lock changes in the correct directory are recognized',()=>{
  const dep=fileDiff('apps/a/package.json',{add:['"dependencies": {','"foo": "^1.0.0"','}']});
  assert.deepEqual(rules(dep,fileDiff('apps/b/package-lock.json',{add:['{}']})),['npm-lock-not-updated']);
  assert.deepEqual(rules(dep,fileDiff('apps/a/package-lock.json',{add:['{}']})),[]);
  assert.deepEqual(rules(fileDiff('package.json',{add:['"name": "example"','"version": "1.0.0"']})),[]);
});
test('removing a backup is clean',()=>{
  assert.deepEqual(rules(fileDiff('src/a.js.orig',{status:'D',remove:['old']})),[]);
});
test('combined scanner preserves upstream findings and marks extra blocks',()=>{
  const f=fixture(fileDiff('src/a.js',{add:['debugger;']}));
  const r=scanEngineeringDiff(f.diff,f.nameStatus);
  assert.equal(r.blocking,true);
  assert.ok(r.findings.some(x=>x.rule==='debugger-statement'));
});
