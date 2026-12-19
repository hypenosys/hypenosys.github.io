import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync,writeFileSync,rmSync,mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { observe,observeHistory } from '../core/observe.mjs';

function repo(t){
  const cwd=mkdtempSync(join(tmpdir(),'hy-observe-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  git('init','-q');git('config','user.name','Test');git('config','user.email','test@example.invalid');
  const put=(p,v)=>writeFileSync(join(cwd,p),v);
  const commit=()=>{git('add','-A');git('commit','-qm','fixture');return git('rev-parse','HEAD');};
  put('package.json','{"dependencies":{"alpha":"1"}}');put('package-lock.json','{}');put('app.js','const x=1;\n');
  return {cwd,git,put,commit,base:commit()};
}
test('real Git commits: findings never authorize merge and output excludes source/path',t=>{
  const r=repo(t);r.put('app.js','const x=1;\ndebugger;\n');const head=r.commit();
  const report=observe({cwd:r.cwd,base:r.base,head});
  assert.equal(report.from,r.base);assert.equal(report.head,head);assert.equal(report.mergeAuthorized,false);
  assert.equal(report.coverage.changedPaths,1);
  assert.ok(report.findings.some(x=>x.rule==='debugger-statement'));
  assert.ok(!JSON.stringify(report).includes('app.js'));assert.ok(!JSON.stringify(report).includes('const x'));
  assert.equal(r.git('status','--porcelain'),'');
});
test('semantic dependency change without visible section header; lock deletion is not update',t=>{
  const r=repo(t);r.put('package.json','{"dependencies":{"alpha":"2"}}');rmSync(join(r.cwd,'package-lock.json'));
  const report=observe({cwd:r.cwd,base:r.base,head:r.commit()});
  assert.ok(report.findings.some(x=>x.rule==='manifest-dependencies-without-local-lock-change'));
});
test('semantic dependency key ordering and matching lock change are clean',t=>{
  const r=repo(t);r.put('package.json','{"dependencies":{"alpha":"2"}}');r.put('package-lock.json','{"lockfileVersion":3}');
  const report=observe({cwd:r.cwd,base:r.base,head:r.commit()});
  assert.ok(!report.findings.some(x=>x.rule==='manifest-dependencies-without-local-lock-change'));
});
test('merge-base range excludes base-only changes and history samples exact commits',t=>{
  const r=repo(t);r.git('checkout','-qb','feature');r.put('app.js','const x=2;\n');const head=r.commit();
  r.git('checkout','-qb','base-next',r.base);r.put('new.js','debugger;\n');const base=r.commit();
  const report=observe({cwd:r.cwd,base,head});
  assert.equal(report.from,r.base);assert.equal(report.coverage.changedPaths,1);
  assert.ok(!report.findings.some(x=>x.rule==='debugger-statement'));
  assert.equal(observeHistory({cwd:r.cwd,head:base,count:1})[0].head,base);
});
test('binary coverage and unsupported path are explicit; invalid refs rejected',t=>{
  const r=repo(t);r.put('asset.bin',Buffer.from([0,1,2,3]));const head=r.commit();
  assert.equal(observe({cwd:r.cwd,base:r.base,head}).coverage.binaryFiles,1);
  assert.throws(()=>observe({cwd:r.cwd,base:'HEAD',head}),/Full commit SHA/);
  r.put('bad\tname.js','debugger;\n');const next=r.commit();
  assert.throws(()=>observe({cwd:r.cwd,base:head,head:next}),/Unsupported Git status or path/);
});
