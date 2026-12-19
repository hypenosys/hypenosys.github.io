import test from 'node:test';
import assert from 'node:assert/strict';
import { REPO, REPO_ID, POLICY, assess, sameSnapshot, retryAdvice, failureFingerprint } from '../core/evidence.mjs';
// Synthetic API records exercise contracts; they are not live evidence.
function fixture(){
  const repo={id:REPO_ID,full_name:REPO},head='a'.repeat(40),base='b'.repeat(40);
  const expected={number:504,head,base},pr={id:1,number:504,user:{id:99},head:{sha:head,repo,ref:'feature/x'},base:{sha:base,repo,ref:'develop'},state:'open',draft:true,merged:false};
  const runs=POLICY.map((p,i)=>({id:100+i,workflow_id:p.id,path:p.path,head_sha:head,repository:repo,head_repository:repo,event:'pull_request',run_attempt:1,status:'completed',conclusion:'success',pull_requests:[{id:1,number:504,base:pr.base,head:pr.head}]}));
  const jobsByRun=new Map(runs.map((r,i)=>[r.id,[{id:200+i,name:POLICY[i].job,run_id:r.id,run_attempt:1,head_sha:head,status:'completed',conclusion:'success',check_run_url:'https://api.github.com/repos/'+REPO+'/check-runs/'+(200+i)}]]));
  const checks=POLICY.map((p,i)=>({id:200+i,name:p.job,head_sha:head,app:{slug:'github-actions'},status:'completed',conclusion:'success'}));
  return {pr,expected,runs,jobsByRun,checks,reviews:[]};
}
test('exact five run/job/check chains pass but do not approve task, merge or deployment',()=>{
  const r=assess(fixture());assert.equal(r.ci.state,'pass');assert.equal(r.review.state,'unverified');
  assert.equal(r.mergeAuthorized,false);assert.equal(r.taskCompletionAuthorized,false);assert.equal(r.taskBinding,'unverified');assert.equal(r.deployment,'unverified');
});
test('newest pending run prevents fallback to older passing run',()=>{
  const f=fixture();f.runs.push({...f.runs[0],id:999,status:'in_progress',conclusion:null});const r=assess(f);
  assert.equal(r.ci.state,'unverified');assert.equal(r.ci.workflows[0].state,'pending');
});
test('wrong base, stale job attempt, fake check app or missing chain never pass',()=>{
  const f=fixture();f.runs[0].pull_requests=[{...f.runs[0].pull_requests[0],base:{...f.pr.base,sha:'c'.repeat(40)}}];
  f.jobsByRun.get(101)[0].run_attempt=2;f.checks[2].app.slug='other';f.jobsByRun.delete(103);f.runs.pop();
  assert.deepEqual(assess(f).ci.workflows.map(w=>w.state),['unverified','unverified','unverified','unverified','missing']);
});
test('identity mismatch rejects changed head, wrong repository and wrong base branch',()=>{
  for(const change of [f=>{f.pr.head.sha='c'.repeat(40)},f=>{f.pr.head.repo={id:2,full_name:'other/repo'}},f=>{f.pr.base.ref='master'}]){
    const f=fixture();change(f);assert.throws(()=>assess(f),/identity/);
  }
});
test('author, bot, outsider, stale reviews are not independent approval candidates',()=>{
  const f=fixture();const mk=(id,userId,type='User',assoc='MEMBER',commit_id=f.expected.head)=>({id,user:{id:userId,type},author_association:assoc,commit_id,state:'APPROVED'});
  f.reviews=[mk(1,99),mk(2,2,'Bot'),mk(3,3,'User','NONE'),mk(4,4,'User','MEMBER','c'.repeat(40))];
  assert.equal(assess(f).review.state,'unverified');f.reviews.push(mk(5,5));
  assert.equal(assess(f).review.state,'approval-candidate');assert.equal(assess(f).review.authorityVerified,false);
  f.reviews.push({...mk(6,5),state:'CHANGES_REQUESTED'});assert.equal(assess(f).review.state,'changes-requested');
  f.reviews.push({...mk(7,5),state:'DISMISSED'});assert.equal(assess(f).review.state,'unverified');
});
test('repeated complete failure signature is advisory, pending is insufficient',()=>{
  const f=fixture();f.runs[0].conclusion='failure';const r=assess(f);
  assert.equal(r.ci.state,'failed');assert.ok(r.failureFingerprint);assert.equal(retryAdvice(r.failureFingerprint,r.failureFingerprint),'investigate-repeated-workflow-failure');
  assert.equal(failureFingerprint([{state:'pending'}]),null);assert.equal(retryAdvice(null,null),'insufficient-failure-evidence');
});
test('snapshot changes invalidate evidence collection',()=>{
  const f=fixture();assert.ok(sameSnapshot(f.pr,structuredClone(f.pr)));assert.ok(!sameSnapshot(f.pr,{...f.pr,draft:false}));
});
