import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {recommend,routeGit} from '../core/review-router.mjs';
const source=JSON.parse(readFileSync(new URL('../learning/sources.json',import.meta.url)));
const change=(path,opts={})=>({path,status:'M',added:3,removed:1,binary:false,signals:[],...opts});
const names=r=>r.reviewers.map(x=>x.role);
test('auth and privacy route to security/privacy; no reviewer assigned',()=>{
  const r=recommend([change('assets/javascript/auth.js'),change('privacidad.html')],source);
  assert.equal(r.risk,'high');for(const role of ['security','privacy','ui','ux','code','qa','skeptical'])assert.ok(names(r).includes(role),role);
  assert.ok(r.reviewers.every(x=>x.assignment==='not-assigned'&&x.reviewState==='unverified'));
  assert.equal(r.mergeAuthorized,false);
});
test('data, infra, dependency and perf surfaces activate specialists',()=>{
  const r=recommend([change('migrations/001.sql'),change('.github/workflows/test.yml'),change('package.json'),change('src/cache.js')],source);
  for(const role of ['data','infrastructure','security','performance','architecture'])assert.ok(names(r).includes(role),role);
  assert.ok(r.lessons.some(x=>x.id==='benchmark-lockfiles'));assert.ok(r.lessons.every(x=>x.status==='proposed'));
});
test('unknown, binary and type changes are escalated instead of silently ignored',()=>{
  const r=recommend([change('new.unknown',{binary:true,status:'T'})],source);
  assert.equal(r.risk,'high');assert.equal(r.coverage.binaryFiles,1);assert.equal(r.coverage.typeChanges,1);
  assert.ok(r.surfaces.some(s=>s.name==='unknown'));assert.ok(names(r).includes('skeptical'));
});
test('size increases risk, docs never require fake authorization, stable ordering',()=>{
  const small=recommend([change('README.md')],source);
  assert.equal(small.risk,'low');assert.equal(small.taskCompletionAuthorized,false);
  const changes=[change('src/app.js',{added:1001}),change('tests/app.test.js')];
  const r=recommend(changes,source);assert.equal(r.risk,'high');assert.deepEqual(r,recommend(changes.reverse(),source));
});
test('adding a sensitive surface cannot remove specialist recommendation',()=>{
  const a=recommend([change('src/app.js')],source),b=recommend([change('src/app.js'),change('auth/token.js')],source);
  assert.ok(names(a).every(x=>names(b).includes(x)));assert.ok(names(b).includes('security'));
});
function repo(t){
  const cwd=mkdtempSync(join(tmpdir(),'hy-route-'));t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  git('init','-q');git('config','user.name','Test');git('config','user.email','test@example.invalid');
  const put=(p,v)=>{mkdirSync(dirname(join(cwd,p)),{recursive:true});writeFileSync(join(cwd,p),v);};
  const commit=()=>{git('add','-A');git('commit','-qm','fixture');return git('rev-parse','HEAD');};
  put('src/app.js','const x=1;\n');put('auth/token.js','export const token=1;\n');return {cwd,git,put,commit,base:commit()};
}
test('real Git routing detects content in generic paths and removed auth path',t=>{
  const r=repo(t);r.put('src/app.js','const Authorization="test";\n');rmSync(join(r.cwd,'auth/token.js'));
  const head=r.commit(),report=routeGit({cwd:r.cwd,base:r.base,head,pr:1,source});
  assert.equal(report.from,r.base);assert.equal(report.coverage.deletedPaths,1);
  assert.equal(report.surfaces.find(s=>s.name==='auth').changedPaths,2);
  assert.ok(!JSON.stringify(report).includes('src/app.js'));assert.ok(!JSON.stringify(report).includes('Authorization'));
  assert.equal(r.git('status','--porcelain'),'');
});
test('real Git merge-base excludes base-only changes and renames preserve old surface',t=>{
  const r=repo(t);r.git('checkout','-qb','feature');r.git('mv','auth/token.js','src/value.js');const head=r.commit();
  r.git('checkout','-qb','base-next',r.base);r.put('privacidad.html','base only');const base=r.commit();
  const report=routeGit({cwd:r.cwd,base,head,pr:2,source});
  assert.equal(report.from,r.base);assert.ok(report.surfaces.some(s=>s.name==='auth'));assert.ok(!report.surfaces.some(s=>s.name==='pii'));
  assert.throws(()=>routeGit({cwd:r.cwd,base:'HEAD',head,pr:2,source}),/SHA/);
});
test('unsupported paths fail explicitly and binary is visible',t=>{
  const r=repo(t);r.put('asset.bin',Buffer.from([0,1,2,3]));const head=r.commit();
  assert.equal(routeGit({cwd:r.cwd,base:r.base,head,pr:3,source}).coverage.binaryFiles,1);
  r.put('bad\tname.js','x');const next=r.commit();assert.throws(()=>routeGit({cwd:r.cwd,base:head,head:next,pr:3,source}),/Unsupported/);
});
