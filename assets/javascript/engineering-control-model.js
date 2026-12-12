/* Pure read-only presentation model. Reports are historical records, not authorization. */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.EngineeringControlModel=api;
})(typeof window!=='undefined'?window:null,function(){
  'use strict';
  const REPO='hypenosys/hypenosys.github.io',PR=504,REPO_ID=629427680;
  const SHA=/^[a-f0-9]{40}$/;
  const id=n=>Number.isSafeInteger(n)&&n>0;
  const count=n=>Number.isSafeInteger(n)&&n>=0;
  const stamp=t=>typeof t==='string'&&Number.isFinite(Date.parse(t));
  const repo=r=>r?.id===REPO_ID&&r?.full_name===REPO;
  const known=[
    ['github-actions','benchmark'],['github-actions','observe'],['github-actions','evidence'],
    ['github-actions','changelog'],['github-actions','site-contract'],
    ['github-actions','Playwright · HAIS terminal (PAPER)'],
    ['cloudflare-workers-and-pages','Workers Builds: hypenosys-gatekeeper']
  ];
  function prIdentity(p){
    return p?.number===PR&&repo(p.base?.repo)&&repo(p.head?.repo)&&p.base.ref==='develop'&&
      SHA.test(p.head.sha||'')&&SHA.test(p.base.sha||'')&&['open','closed'].includes(p.state)&&
      typeof p.draft==='boolean'&&typeof p.merged==='boolean';
  }
  function samePR(a,b){
    return prIdentity(a)&&prIdentity(b)&&a.head.sha===b.head.sha&&a.base.sha===b.base.sha&&
      a.state===b.state&&a.draft===b.draft&&a.merged===b.merged&&a.updated_at===b.updated_at;
  }
  function score(s){
    if(!s||!['detected','planted','falsePositives','clean','errors'].every(k=>count(s[k]))||
      !s.planted||!s.clean||s.detected>s.planted||s.falsePositives>s.clean||s.errors!==0)throw Error('Invalid benchmark report');
    return {detected:s.detected,planted:s.planted,falsePositives:s.falsePositives,clean:s.clean};
  }
  function readSnapshot(s){
    if(s?.schema!==1||s.repository!==REPO||s.pr!==PR||!SHA.test(s.head||''))throw Error('Invalid snapshot identity');
    for(const k of ['benchmark','observation','evidence']){
      const r=s[k];
      if(r?.head!==s.head||!id(r.runId)||!id(r.jobId)||!stamp(r.completedAt)||!Array.isArray(r.reports))throw Error('Invalid source');
    }
    const b=s.benchmark.reports[0],o=s.observation.reports.find(x=>x.mode==='observe-only'),
      h=s.observation.reports.find(x=>x.mode==='observe-history'),e=s.evidence.reports[0];
    if(!b||!SHA.test(b.upstream||'')||o?.head!==s.head||e?.head!==s.head||e.pr!==PR||e.repository!==REPO||
      e.base!==o.base||!SHA.test(o.base||'')||e.mergeAuthorized!==false||e.taskCompletionAuthorized!==false||
      !Array.isArray(o.findings)||!Array.isArray(h?.samples)||!Array.isArray(e.ci?.workflows)||!stamp(e.collectedAt))throw Error('Invalid report binding');
    const findings=o.findings.map(f=>{
      if(!/^[a-z0-9-]{1,100}$/.test(f.rule)||!['block','flag'].includes(f.severity)||!count(f.count))throw Error('Invalid finding');
      return {rule:f.rule,severity:f.severity,count:f.count};
    });
    const findingCount=findings.reduce((n,f)=>n+f.count,0);
    if(findingCount!==o.findingCount||!count(o.coverage?.changedPaths))throw Error('Invalid coverage');
    const history=h.samples.map(x=>{
      if(!SHA.test(x.head||'')||!SHA.test(x.base||'')||!count(x.findingCount)||!count(x.coverage?.changedPaths))throw Error('Invalid history');
      return {head:x.head,base:x.base,count:x.findingCount,paths:x.coverage.changedPaths};
    });
    const evidence=e.ci.workflows.map(w=>{
      if(typeof w.job!=='string'||!['pass','pending','missing','failed','unverified'].includes(w.state)||
        !(w.runId===null||id(w.runId)))throw Error('Invalid evidence workflow');
      return {job:w.job,state:w.state,runId:w.runId};
    });
    return {head:s.head,base:o.base,upstream:b.upstream,baseline:score(b.baseline),enhanced:score(b.hypenosys),
      findings,findingCount,paths:o.coverage.changedPaths,history,evidence,evidenceAt:e.collectedAt,
      sources:Object.fromEntries(['benchmark','observation','evidence'].map(k=>[k,{runId:s[k].runId,jobId:s[k].jobId,completedAt:s[k].completedAt}]))};
  }
  function liveModel(pr,checks,after){
    if(!samePR(pr,after)||!Array.isArray(checks))throw Error('PR changed or invalid data');
    const rows=known.map(([app,name])=>{
      const matches=checks.filter(c=>c.app?.slug===app&&c.name===name&&c.head_sha===pr.head.sha&&id(c.id)).sort((a,b)=>b.id-a.id);
      const c=matches[0];
      const state=!c?'missing':c.status!=='completed'?'pending':c.conclusion==='success'?'pass':'non-pass';
      return {name,app,state,id:c?.id??null};
    });
    return {head:pr.head.sha,base:pr.base.sha,state:pr.state,merged:pr.merged,draft:pr.draft,rows,
      pass:rows.filter(r=>r.state==='pass').length,observed:rows.filter(r=>r.id!==null).length,mergeAuthorized:false};
  }
  const runUrl=n=>id(n)?'https://github.com/'+REPO+'/actions/runs/'+n:null;
  const commitUrl=sha=>SHA.test(sha||'')?'https://github.com/'+REPO+'/commit/'+sha:null;
  const prUrl='https://github.com/'+REPO+'/pull/'+PR;
  function snapshotRelation(s,live){
    if(!live)return 'unverified';
    return s.head===live.head&&s.base===live.base?'same-sha':'historical';
  }
  return {REPO,PR,readSnapshot,liveModel,snapshotRelation,runUrl,commitUrl,prUrl};
});
