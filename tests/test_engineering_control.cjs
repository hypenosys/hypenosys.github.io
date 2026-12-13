const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const m=require('../assets/javascript/engineering-control-model.js');
const raw=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'../assets/data/engineering/pilot-snapshot.json'),'utf8'));
const s=m.readSnapshot(raw);
function pr(){
  const repo={id:629427680,full_name:m.REPO};
  return {number:504,head:{sha:s.head,repo},base:{sha:s.base,ref:'develop',repo},state:'open',draft:true,merged:false,updated_at:'2026-12-12T22:48:00Z'};
}
test('real captured reports retain provenance and are not current by default',()=>{
  assert.equal(s.baseline.detected,42);assert.equal(s.enhanced.detected,54);
  assert.equal(s.enhanced.falsePositives,0);assert.equal(s.history.length,3);
  assert.equal(m.snapshotRelation(s,null),'unverified');
  assert.match(m.runUrl(s.sources.benchmark.runId),/github\.com\/hypenosys\/hypenosys\.github\.io\/actions\/runs\/\d+$/);
});
test('new pending check supersedes earlier green and other SHA cannot count',()=>{
  const p=pr();const c=(id,head,status,conclusion)=>({id,head_sha:head,status,conclusion,name:'benchmark',app:{slug:'github-actions'}});
  const l=m.liveModel(p,[c(1,s.head,'completed','success'),c(2,s.head,'in_progress',null),c(3,'a'.repeat(40),'completed','success')],p);
  assert.equal(l.rows[0].state,'pending');assert.equal(l.pass,0);assert.equal(l.mergeAuthorized,false);
});
test('changed PR snapshot, wrong repo and altered report bindings are rejected',()=>{
  const p=pr();assert.throws(()=>m.liveModel(p,[],{...p,head:{...p.head,sha:'a'.repeat(40)}}));
  assert.throws(()=>m.liveModel({...p,base:{...p.base,ref:'master'}},[],p));
  const invalid=structuredClone(raw);invalid.evidence.reports[0].head='a'.repeat(40);assert.throws(()=>m.readSnapshot(invalid));
  assert.equal(m.runUrl('javascript:alert(1)'),null);assert.equal(m.commitUrl('https://evil.test'),null);
});
test('historical and current snapshot relationship never grants approval',()=>{
  const p=pr(),l=m.liveModel(p,[],p);assert.equal(m.snapshotRelation(s,l),'same-sha');
  assert.equal(m.snapshotRelation(s,{...l,head:'a'.repeat(40)}),'historical');assert.equal(l.mergeAuthorized,false);
});

const extended=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'../assets/data/engineering/extended-snapshot.json'),'utf8'));
test('real extended reports preserve evidence and scores',()=>{
  const v=m.readExtended(extended);
  assert.equal(v.learning.lessons.length,6);assert.equal(v.learning.sourceCount,4);
  assert.equal(v.routing.reviewers.length,11);assert.equal(v.routing.paths,60);
  assert.deepEqual(v.contracts.adversarial,{passed:30,total:30});assert.deepEqual(v.contracts.legitimate,{passed:17,total:17});
  assert.equal(m.snapshotRelation(v,null),'unverified');
});
test('role and surface filter is contextual and empty when invalid',()=>{
  const v=m.readExtended(extended);
  assert.deepEqual(m.filterLessons(v.learning.lessons,'boinabot','dependencies').map(x=>x.id),['benchmark-lockfiles']);
  assert.equal(m.filterLessons(v.learning.lessons,'invalid','').length,0);
});
test('extended report rejects altered identity, authority, inconsistent scores and source references',()=>{
  for(const modify of [x=>x.routing.report.head='a'.repeat(40),x=>x.learning.report.lessons[0].policyAuthorized=true,x=>x.routing.report.reviewers[0].assignment='assigned',x=>x.contracts.report.adversarial.passed--,x=>x.learning.report.lessons[0].evidence[0].sourceHash='f'.repeat(64)]){
    const x=structuredClone(extended);modify(x);assert.throws(()=>m.readExtended(x),/Invalid extended evidence/);
  }
});

test('handoff separates captures from live and refuses authority, strips guidance',()=>{
  const v=m.buildHandoff({role:'boinabot',coreRaw:raw,extendedRaw:extended,live:null,candidates:null});
  assert.equal(v.mode,'engineering-advisory-handoff');assert.equal(v.delivery,'manual-export-not-sent');
  assert.equal(v.taskBinding.state,'inventory-unverified');assert.equal(v.captures.extended.relation,'unverified');
  assert.ok(v.lessons.some(x=>x.id==='benchmark-lockfiles'));assert.ok(!v.lessons.some(x=>x.id==='benchmark-ci-bypass'));
  assert.ok(v.lessons.every(x=>!Object.hasOwn(x,'guidance')));assert.ok(Object.values(v.authority).every(x=>x===false));
  const bad=structuredClone(extended);bad.routing.report.mergeAuthorized=true;
  assert.throws(()=>m.buildHandoff({role:'paco',coreRaw:raw,extendedRaw:bad}));assert.throws(()=>m.buildHandoff({role:'unknown',coreRaw:raw,extendedRaw:extended}));
});
test('task reference requires exact workspace, repo, PR and explicit link',()=>{
  const a={id:123,organizationId:'hypenosys',repository:m.REPO,external_links:[{url:m.prUrl}]};
  const tasks=[a,{...a,id:124,organizationId:'hais'},{...a,id:125,repository:'other/repo'},{...a,id:126,external_links:[{url:m.prUrl+'0'}]},{...a,id:127,external_links:[{url:m.prUrl+'?x=1'}]}];
  assert.deepEqual(m.taskCandidates(tasks),[{id:'123'}]);assert.equal(m.taskCandidates(null),null);
  const v=m.buildHandoff({role:'paco',coreRaw:raw,extendedRaw:extended,candidates:m.taskCandidates(tasks)});
  assert.equal(v.taskBinding.state,'candidate-reference');assert.equal(v.taskBinding.verified,false);assert.equal(v.authority.taskCompletionAuthorized,false);
});
test('historical sources do not inherit green live state',()=>{
  const p=pr(),l=m.liveModel(p,[],p),v=m.buildHandoff({role:'paco',coreRaw:raw,extendedRaw:extended,live:l,candidates:[]});
  assert.equal(v.captures.core.relation,'same-sha');assert.equal(v.captures.extended.relation,'historical');assert.equal(v.taskBinding.state,'no-explicit-reference');
  assert.equal(v.live.checks.length,12);
});
