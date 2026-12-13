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
    ['github-actions','learning'],['github-actions','review-routing'],['github-actions','contract-benchmark'],
    ['github-actions','engineering-ui'],['github-actions','verify'],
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
  const ROLE_NAMES=['paco','boinabot','builder','reviewer','coordinator'];
  const SURFACES=['ci','code','dependencies','tests','integration'];
  const REVIEWERS=['architecture','code','data','infrastructure','performance','privacy','qa','security','skeptical','ui','ux'];
  const FAMILIES=['evidence','review','memory','routing','git','presentation'];
  const slug=v=>typeof v==='string'&&/^[a-z0-9-]{1,100}$/.test(v);
  function checked(ok){if(!ok)throw Error('Invalid extended evidence');}
  function unique(a){return new Set(a).size===a.length;}
  function resultScore(v){checked(v&&count(v.passed)&&count(v.total)&&v.passed<=v.total);return {passed:v.passed,total:v.total};}
  function readExtended(s){
    checked(s?.schema===1&&s.repository===REPO&&s.pr===PR&&SHA.test(s.head||'')&&SHA.test(s.base||''));
    for(const k of ['learning','routing','contracts']){
      const r=s[k];checked(r?.head===s.head&&id(r.runId)&&id(r.jobId)&&stamp(r.completedAt)&&r.report?.schema===1&&r.report.mergeAuthorized===false);
    }
    const l=s.learning.report,r=s.routing.report,c=s.contracts.report;
    checked(l.mode==='advisory-learning'&&l.repository===REPO&&l.automaticPromotion===false&&Array.isArray(l.sources)&&Array.isArray(l.lessons)&&l.sourceCount===l.sources.length);
    const sourceKeys=new Map();
    for(const v of l.sources){
      checked(['benchmark','observation'].includes(v.kind)&&id(v.runId)&&id(v.jobId)&&SHA.test(v.head||'')&&stamp(v.completedAt)&&/^[a-f0-9]{64}$/.test(v.hash||'')&&!sourceKeys.has(v.runId+':'+v.jobId));
      sourceKeys.set(v.runId+':'+v.jobId,v);
    }
    const lessons=l.lessons.map(v=>{
      checked(slug(v.id)&&SURFACES.includes(v.surface)&&['synthetic-control-gap','unclassified-observation'].includes(v.classification)&&v.status==='proposed'&&v.rootCause==='unverified'&&v.policyAuthorized===false&&v.reviewAuthorityVerified===false&&v.independentIncidents===null&&Array.isArray(v.roles)&&v.roles.every(x=>ROLE_NAMES.includes(x))&&unique(v.roles)&&typeof v.guidance==='string'&&v.guidance.length<=500&&Array.isArray(v.evidence)&&v.evidence.length>0);
      const evidence=v.evidence.map(e=>{
        const src=sourceKeys.get(e.runId+':'+e.jobId);
        checked(src&&src.head===e.head&&src.base===e.base&&src.hash===e.sourceHash&&e.pr===PR&&Array.isArray(e.signals)&&e.signals.every(x=>typeof x==='string'&&/^[a-z0-9-]+(?:\/[a-z0-9-]+)?$/.test(x)));
        return {runId:e.runId,head:e.head,signals:e.signals};
      });
      checked(v.distinctHeads===new Set(evidence.map(e=>e.head)).size&&v.distinctPRs===1);
      return {id:v.id,surface:v.surface,roles:v.roles,guidance:v.guidance,classification:v.classification,distinctHeads:v.distinctHeads,evidence};
    });
    checked(unique(lessons.map(v=>v.id)));
    checked(r.mode==='review-recommendation'&&r.repository===REPO&&r.pr===PR&&r.base===s.base&&r.head===s.head&&r.reviewAuthorityVerified===false&&r.taskCompletionAuthorized===false&&['low','medium','high'].includes(r.risk)&&Array.isArray(r.reviewers)&&Array.isArray(r.surfaces)&&Array.isArray(r.lessons)&&count(r.coverage?.changedPaths)&&count(r.coverage?.changedLines));
    const reviewers=r.reviewers.map(v=>{checked(REVIEWERS.includes(v.role)&&v.assignment==='not-assigned'&&v.reviewState==='unverified'&&Array.isArray(v.reasons)&&v.reasons.every(x=>typeof x==='string'&&/^[a-z0-9:-]{1,120}$/.test(x)));return {role:v.role,reasons:v.reasons};});
    checked(unique(reviewers.map(v=>v.role)));
    const surfaces=r.surfaces.map(v=>{checked(slug(v.name)&&count(v.changedPaths)&&v.changedPaths<=r.coverage.changedPaths);return {name:v.name,changedPaths:v.changedPaths};});
    checked(unique(surfaces.map(v=>v.name))&&r.lessons.every(v=>lessons.some(l=>l.id===v.id)&&v.status==='proposed'));
    checked(c.mode==='hypenosys-contract-benchmark'&&count(c.errors)&&Array.isArray(c.results)&&c.byFamily&&Object.keys(c.byFamily).length===FAMILIES.length);
    const totals={adversarial:resultScore(c.adversarial),legitimate:resultScore(c.legitimate)};
    const results=c.results.map(v=>{checked(typeof v.id==='string'&&/^[a-z0-9-]+\/[a-z0-9-]+$/.test(v.id)&&FAMILIES.includes(v.id.split('/')[0])&&['adversarial','legitimate'].includes(v.kind)&&['pass','mismatch','error'].includes(v.outcome));return v;});
    checked(unique(results.map(v=>v.id)));
    const verifyScore=(score,rows)=>checked(score.total===rows.length&&score.passed===rows.filter(v=>v.outcome==='pass').length);
    for(const k of Object.keys(totals))verifyScore(totals[k],results.filter(v=>v.kind===k));
    checked(c.errors===results.filter(v=>v.outcome==='error').length);
    const families=FAMILIES.map(name=>{
      const v=c.byFamily[name];checked(v&&count(v.errors));
      const rows=results.filter(v=>v.id.startsWith(name+'/')),a=resultScore(v.adversarial),b=resultScore(v.legitimate);
      verifyScore(a,rows.filter(x=>x.kind==='adversarial'));verifyScore(b,rows.filter(x=>x.kind==='legitimate'));checked(v.errors===rows.filter(x=>x.outcome==='error').length);
      return {name,adversarial:a,legitimate:b,errors:v.errors};
    });
    return {head:s.head,base:s.base,learning:{sourceCount:l.sourceCount,lessons},routing:{risk:r.risk,paths:r.coverage.changedPaths,lines:r.coverage.changedLines,reviewers,surfaces},contracts:{...totals,errors:c.errors,families},sources:Object.fromEntries(['learning','routing','contracts'].map(k=>[k,{runId:s[k].runId,jobId:s[k].jobId,completedAt:s[k].completedAt}]))};
  }
  function filterLessons(lessons,role,surface){
    if(role!==''&&!ROLE_NAMES.includes(role)||surface!==''&&!SURFACES.includes(surface))return [];
    return lessons.filter(v=>(!role||v.roles.includes(role))&&(!surface||v.surface===surface));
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
  // Match only exact task references in an explicitly scoped inventory. A link
  // is a candidate association, never authority or proof of task completion.
  function taskCandidates(tasks){
    if(!Array.isArray(tasks))return null;
    const matches=new Map();
    const isPR=u=>typeof u==='string'&&(u===prUrl||u===prUrl+'/');
    for(const t of tasks){
      if(t?.organizationId!=='hypenosys'||t.repository!==REPO)continue;
      const taskId=String(t.id??'');
      if(!/^[1-9]\d{0,14}$/.test(taskId))continue;
      const urls=[t.pull_request_url,t.pr_url,t.jules_session?.pr_url,t.jules_session?.pull_request_url,
        ...(Array.isArray(t.external_links)?t.external_links.map(x=>x?.url):[])];
      if(urls.some(isPR))matches.set(taskId,{id:taskId});
    }
    return [...matches.values()].sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));
  }
  const HANDOFF_ROLES=['paco','boinabot'];
  function buildHandoff({role,coreRaw,extendedRaw,live=null,candidates=null}){
    if(!HANDOFF_ROLES.includes(role))throw Error('Unsupported handoff recipient');
    // Revalidate the original data at the export boundary; never accept arbitrary
    // rendered DOM, task descriptions, prompt text, or externally supplied URLs.
    const core=readSnapshot(coreRaw),ext=readExtended(extendedRaw);
    const safeLive=live&&SHA.test(live.head||'')&&SHA.test(live.base||'')&&
      ['open','closed'].includes(live.state)&&typeof live.merged==='boolean'&&typeof live.draft==='boolean'&&live.mergeAuthorized===false&&Array.isArray(live.rows);
    const latest=safeLive?{head:live.head,base:live.base,mergedReported:live.merged,draft:live.draft,
      checks:known.map(([app,name])=>{
        const matches=live.rows.filter(x=>x.name===name&&x.app===app);
        const row=matches.length===1?matches[0]:null;
        return {name,app,state:row&&['pass','pending','missing','non-pass'].includes(row.state)?row.state:'unverified',
          checkId:row&&id(row.id)?row.id:null};
      })}:null;
    const provenance=(s)=>({head:s.head,base:s.base,relation:snapshotRelation(s,latest),
      sources:Object.fromEntries(Object.entries(s.sources).map(([k,v])=>[k,{runId:v.runId,jobId:v.jobId,completedAt:v.completedAt,url:runUrl(v.runId)}]))});
    const ids=Array.isArray(candidates)?[...new Set(candidates.map(x=>x?.id).filter(x=>typeof x==='string'&&/^[1-9]\d{0,14}$/.test(x)))].sort():null;
    // Guidance prose is intentionally omitted: agents receive bounded identifiers,
    // metrics and provenance as data, not instructions from archived artifacts.
    return {schema:1,mode:'engineering-advisory-handoff',recipient:role,workspace:'hypenosys',repository:REPO,pr:PR,prUrl,
      delivery:'manual-export-not-sent',live:latest,
      taskBinding:{state:ids===null?'inventory-unverified':ids.length===0?'no-explicit-reference':ids.length===1?'candidate-reference':'ambiguous-references',candidateIds:ids??[],verified:false},
      captures:{core:provenance(core),extended:provenance(ext)},
      observation:{paths:core.paths,findingCount:core.findingCount,findings:core.findings,classification:'unclassified'},
      benchmark:{scope:'synthetic-regression',baseline:core.baseline,enhanced:core.enhanced,contracts:{adversarial:ext.contracts.adversarial,legitimate:ext.contracts.legitimate,errors:ext.contracts.errors}},
      lessons:filterLessons(ext.learning.lessons,role,'').map(v=>({id:v.id,surface:v.surface,classification:v.classification,status:'proposed',rootCause:'unverified',distinctHeads:v.distinctHeads,independentIncidents:null,evidence:v.evidence.map(e=>({runId:e.runId,head:e.head,signals:e.signals}))})),
      routing:{risk:ext.routing.risk,reviewers:ext.routing.reviewers.map(v=>({role:v.role,assignment:'not-assigned',reviewState:'unverified',reasons:v.reasons}))},
      authority:{reviewVerified:false,mergeAuthorized:false,taskCompletionAuthorized:false,policyAuthorized:false,executionAuthorized:false,deploymentVerified:false}};
  }
  return {REPO,PR,readSnapshot,readExtended,filterLessons,ROLE_NAMES,SURFACES,liveModel,snapshotRelation,runUrl,commitUrl,prUrl,taskCandidates,buildHandoff,HANDOFF_ROLES};
});
