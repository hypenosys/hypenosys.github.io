// Read-only live GitHub collector. Fixed host, repository and endpoint families.
// Use only the scoped CI token, if present; never print API bodies or token.
import { REPO, SHA, validateIdentity, sameSnapshot, selectRuns, assess } from './core/evidence.mjs';
const ROOT='https://api.github.com/repos/'+REPO;
const token=process.env.GH_TOKEN;
async function get(path){
  const response=await fetch(ROOT+path,{headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',
    ...(token?{Authorization:'Bearer '+token}:{})},redirect:'error',signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw Error('GitHub API status '+response.status);
  return response.json();
}
async function pages(path,key){
  const rows=[];
  for(let page=1;page<=10;page++){
    const data=await get(path+(path.includes('?')?'&':'?')+'per_page=100&page='+page);
    const batch=key?data[key]:data;
    if(!Array.isArray(batch))throw Error('Malformed paginated response');
    rows.push(...batch);
    if(batch.length<100){
      if(key&&Number.isInteger(data.total_count)&&rows.length<data.total_count)throw Error('Incomplete API collection');
      return rows;
    }
  }
  throw Error('API collection limit reached');
}
try{
  const args=process.argv.slice(2);
  if(args.length!==3||!/^[1-9]\d{0,8}$/.test(args[0])||!SHA.test(args[1])||!SHA.test(args[2]))throw Error('Expected PR_NUMBER BASE_SHA HEAD_SHA');
  const expected={number:Number(args[0]),base:args[1],head:args[2]};
  const path='/pulls/'+expected.number;
  const pr=await get(path);validateIdentity(pr,expected);
  const [runs,checks,reviews]=await Promise.all([
    pages('/actions/runs?head_sha='+expected.head+'&event=pull_request','workflow_runs'),
    pages('/commits/'+expected.head+'/check-runs?filter=all','check_runs'),
    pages(path+'/reviews')
  ]);
  const jobsByRun=new Map();
  for(const {run} of selectRuns(runs)){
    if(run?.status==='completed'&&run.conclusion==='success'&&Number.isSafeInteger(run.run_attempt)&&run.run_attempt>0){
      jobsByRun.set(run.id,await pages('/actions/runs/'+run.id+'/attempts/'+run.run_attempt+'/jobs','jobs'));
    }
  }
  const after=await get(path);validateIdentity(after,expected);
  if(!sameSnapshot(pr,after))throw Error('PR changed during collection');
  const report=assess({pr,expected,runs,jobsByRun,checks,reviews});
  console.log(JSON.stringify({...report,collectedAt:new Date().toISOString()},null,2));
}catch(e){
  // Fixed error text, no URL or body leaks.
  console.error('Evidence unavailable: API, identity, pagination or snapshot validation failed.');
  process.exitCode=1;
}
