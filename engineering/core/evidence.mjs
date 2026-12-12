// R3: pure assessment of GitHub API records. Never an authorization decision.
// Records must come from the read-only collector, not agent-authored JSON.
import { createHash } from 'node:crypto';
export const REPO='hypenosys/hypenosys.github.io';
export const REPO_ID=629427680;
export const SHA=/^[0-9a-f]{40}$/;
export const POLICY=Object.freeze([
  [442372402,'.github/workflows/engineering-quality-gate.yml','benchmark'],
  [444650691,'.github/workflows/engineering-observation.yml','observe'],
  [282472263,'.github/workflows/enforce-changelog.yml','changelog'],
  [422651055,'.github/workflows/site-mission-compliance.yml','site-contract'],
  [403650914,'.github/workflows/hais-terminal-playwright.yml','Playwright · HAIS terminal (PAPER)']
].map(([id,path,job])=>Object.freeze({id,path,job})));
const positiveInt=n=>Number.isSafeInteger(n)&&n>0;
const latest=(a,b)=>b.id-a.id;
const repoMatch=r=>r?.id===REPO_ID&&r?.full_name===REPO;
export function validateIdentity(pr,expected){
  if(!positiveInt(expected?.number)||!SHA.test(expected?.head||'')||!SHA.test(expected?.base||''))throw Error('Invalid expected identity');
  if(pr?.number!==expected.number||!positiveInt(pr.id)||!repoMatch(pr.base?.repo)||!repoMatch(pr.head?.repo)||
    pr.base.ref!=='develop'||pr.head.sha!==expected.head||pr.base.sha!==expected.base)throw Error('PR identity changed or outside pilot scope');
}
export function sameSnapshot(a,b){
  return a.id===b.id&&a.number===b.number&&a.head?.sha===b.head?.sha&&a.base?.sha===b.base?.sha&&
    a.base?.ref===b.base?.ref&&a.head?.ref===b.head?.ref&&a.state===b.state&&a.draft===b.draft&&
    a.merged===b.merged&&a.merge_commit_sha===b.merge_commit_sha&&a.updated_at===b.updated_at&&a.user?.id===b.user?.id;
}
function runBinding(r,p,expected,pr){
  return r.path===p.path&&r.event==='pull_request'&&r.head_sha===expected.head&&repoMatch(r.repository)&&repoMatch(r.head_repository)&&
    Array.isArray(r.pull_requests)&&r.pull_requests.some(a=>a.number===expected.number&&a.id===pr.id&&
    a.head?.sha===expected.head&&a.base?.sha===expected.base&&a.base?.ref==='develop'&&
    a.head?.repo?.id===REPO_ID&&a.base?.repo?.id===REPO_ID);
}
// Select the newest observed run, even if it is pending or mismatched.
// Never fall back to a green older run when a newer one exists.
export function selectRuns(runs){
  return POLICY.map(p=>({policy:p,run:runs.filter(r=>r.workflow_id===p.id&&positiveInt(r.id)).sort(latest)[0]??null}));
}
function checkOne(p,r,jobs,checks,expected,pr){
  const out={workflow:p.path,job:p.job,runId:r?.id??null,attempt:r?.run_attempt??null};
  const result=(state,reason,extra={})=>({...out,state,reason,...extra});
  if(!r)return result('missing','workflow-run-absent');
  if(!positiveInt(r.run_attempt)||!runBinding(r,p,expected,pr))return result('unverified','run-identity-mismatch');
  if(r.status!=='completed')return result('pending','workflow-not-completed');
  if(r.conclusion!=='success')return result('failed','workflow-not-success');
  const matches=jobs.filter(j=>j.name===p.job);
  if(matches.length!==1)return result('unverified','job-missing-or-ambiguous');
  const j=matches[0];
  if(!positiveInt(j.id)||j.run_id!==r.id||j.run_attempt!==r.run_attempt||j.head_sha!==expected.head||
    j.status!=='completed'||j.conclusion!=='success')return result('unverified','job-identity-or-result-mismatch');
  const prefix='https://api.github.com/repos/'+REPO+'/check-runs/';
  const id=typeof j.check_run_url==='string'&&j.check_run_url.startsWith(prefix)?Number(j.check_run_url.slice(prefix.length)):0;
  if(!positiveInt(id)||j.check_run_url!==prefix+id)return result('unverified','check-reference-invalid');
  const c=checks.find(x=>x.id===id);
  if(!c||c.name!==p.job||c.head_sha!==expected.head||c.app?.slug!=='github-actions'||c.status!=='completed'||c.conclusion!=='success')
    return result('unverified','check-run-not-corroborated');
  return result('pass','run-job-check-match',{jobId:j.id,checkId:id});
}
function reviewState(reviews,pr,head){
  const byUser=new Map();
  for(const r of reviews.filter(r=>positiveInt(r.id)&&positiveInt(r.user?.id)&&
    ['APPROVED','CHANGES_REQUESTED','DISMISSED'].includes(r.state)).sort((a,b)=>a.id-b.id)){
    byUser.set(r.user.id,r);
  }
  const effective=[...byUser.values()];
  const independent=effective.filter(r=>r.user.id!==pr.user?.id&&r.user.type==='User'&&
    ['OWNER','MEMBER','COLLABORATOR'].includes(r.author_association));
  const blocking=effective.filter(r=>r.state==='CHANGES_REQUESTED');
  const candidates=independent.filter(r=>r.state==='APPROVED'&&r.commit_id===head);
  return {state:blocking.length?'changes-requested':candidates.length?'approval-candidate':'unverified',
    candidateReviewIds:candidates.map(r=>r.id).sort((a,b)=>a-b),
    staleApprovalCount:independent.filter(r=>r.state==='APPROVED'&&r.commit_id!==head).length,
    changesRequestedCount:blocking.length,
    authorityVerified:false};
}
export function failureFingerprint(workflows){
  // Only fully observed failed workflow identities; never hash raw logs or secrets.
  // This is a coarse workflow-level signal, not proof of identical root cause.
  if(!Array.isArray(workflows)||workflows.some(w=>!['pass','failed'].includes(w.state)))return null;
  const failed=workflows.filter(w=>w.state==='failed').map(w=>w.workflow+':'+w.reason).sort();
  return failed.length?createHash('sha256').update(JSON.stringify(failed)).digest('hex'):null;
}
export function retryAdvice(previous,current){
  if(!current)return 'insufficient-failure-evidence';
  return previous===current?'investigate-repeated-workflow-failure':'inspect-failure';
}
export function assess({pr,expected,runs,jobsByRun,checks,reviews}){
  validateIdentity(pr,expected);
  const workflows=selectRuns(runs).map(({policy,run})=>checkOne(policy,run,run?jobsByRun.get(run.id)||[]:[],checks,expected,pr));
  const review=reviewState(reviews,pr,expected.head);
  const state=workflows.some(w=>w.state==='failed')?'failed':workflows.every(w=>w.state==='pass')?'pass':'unverified';
  return {schema:1,mode:'evidence-observation',repository:REPO,pr:expected.number,base:expected.base,head:expected.head,
    ci:{state,policy:'engineering-pr-pilot-v1',workflows,externalCheck:{name:'Workers Builds: hypenosys-gatekeeper',
      observed:checks.some(c=>c.name==='Workers Builds: hypenosys-gatekeeper'&&c.head_sha===expected.head&&c.app?.slug==='cloudflare-workers-and-pages'),
      deploymentVerified:false},branchProtectionVerified:false},
    review,taskBinding:'unverified',merge:{state:pr.merged===true?'reported-merged':'not-merged',draft:pr.draft===true},
    deployment:'unverified',failureFingerprint:failureFingerprint(workflows),mergeAuthorized:false,taskCompletionAuthorized:false};
}
