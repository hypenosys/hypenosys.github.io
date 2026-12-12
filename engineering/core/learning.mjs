// R5: versioned evidence, deterministic advisory retrieval; no automatic policy promotion.
import { createHash } from 'node:crypto';
const REPO='hypenosys/hypenosys.github.io', SHA=/^[a-f0-9]{40}$/;
const int=n=>Number.isSafeInteger(n)&&n>0;
const count=n=>Number.isSafeInteger(n)&&n>=0;
const cmp=(a,b)=>a<b?-1:a>b?1:0;
export const ROLES=Object.freeze(['paco','boinabot','builder','reviewer','coordinator']);
export const SURFACES=Object.freeze(['ci','code','dependencies','tests','integration']);
const catalog=[
  {id:'benchmark-ci-bypass',kind:'benchmark',match:'gate-off/',surface:'ci',roles:['paco','builder','reviewer'],guidance:'Revisar bypass de controles CI y hooks; reproducir los casos positivos y limpios antes de modificar el detector.',regression:'engineering/tests/extra-checks.test.mjs'},
  {id:'benchmark-debris',kind:'benchmark',match:'debris/',surface:'code',roles:['builder','reviewer'],guidance:'Revisar residuos de merge y depuración; distinguir eliminación de residuos de su introducción.',regression:'engineering/tests/extra-checks.test.mjs'},
  {id:'benchmark-stubs',kind:'benchmark',match:'stub/',surface:'code',roles:['boinabot','builder','reviewer'],guidance:'Distinguir implementación incompleta de errores explícitos legítimos; ejecutar casos limpios y problemáticos.',regression:'engineering/benchmark.mjs'},
  {id:'benchmark-lockfiles',kind:'benchmark',match:'unlocked-dependency/',surface:'dependencies',roles:['paco','boinabot','builder','reviewer'],guidance:'Contrastar cambios semánticos del manifiesto con lockfiles; revisar workspaces y excepciones.',regression:'engineering/tests/observe.test.mjs'},
  {id:'observation-diff-size',kind:'observation',match:['diff-too-large','oversized-new-file'],surface:'integration',roles:['paco','coordinator','reviewer'],guidance:'Clasificar tamaño del diff y archivos importados mediante procedencia; no asumir defecto ni excluir controles globalmente.',regression:null},
  {id:'observation-suppression',kind:'observation',match:['lint-suppression','skipped-test','type-suppression'],surface:'tests',roles:['paco','boinabot','builder','reviewer'],guidance:'Inspeccionar si los patrones detectados son fixtures intencionales, código importado o supresiones efectivas; conservar hallazgos sin clasificar hasta revisión.',regression:null}
];
function validateScore(s){
  if(!s||!['detected','planted','falsePositives','clean','errors'].every(k=>count(s[k]))||
    s.detected>s.planted||s.falsePositives>s.clean||s.errors!==0||!Array.isArray(s.missed))throw Error('Invalid benchmark score');
  const ids=new Set();
  for(const x of s.missed){
    if(!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(x.id||'')||!['missed','false-positive'].includes(x.outcome)||ids.has(x.id))throw Error('Invalid missed case');
    ids.add(x.id);
  }
  if(s.missed.filter(x=>x.outcome==='missed').length!==s.planted-s.detected||s.missed.filter(x=>x.outcome==='false-positive').length!==s.falsePositives)throw Error('Inconsistent score');
}
function validateSource(r){
  if(!r||r.repository!==REPO||r.pr!==504||!SHA.test(r.head||'')||!int(r.runId)||!int(r.jobId)||!Number.isFinite(Date.parse(r.completedAt)))throw Error('Invalid source identity');
  const p=r.report;
  if(r.kind==='observation'){
    if(!SHA.test(r.base||'')||p?.schema!==1||p.mode!=='observe-only'||p.head!==r.head||p.base!==r.base||p.mergeAuthorized!==false||
      !Array.isArray(p.findings)||!count(p.coverage?.changedPaths)||!count(p.findingCount))throw Error('Invalid observation binding');
    const seen=new Set();let total=0;
    for(const f of p.findings){
      const k=f.rule+':'+f.severity;
      if(!/^[a-z0-9-]{1,100}$/.test(f.rule||'')||!['block','flag'].includes(f.severity)||!int(f.count)||seen.has(k))throw Error('Invalid finding');
      seen.add(k);total+=f.count;
    }
    if(total!==p.findingCount)throw Error('Inconsistent observation count');
  }else if(r.kind==='benchmark'){
    if(r.base!==null||!SHA.test(p?.upstream||''))throw Error('Invalid benchmark binding');
    validateScore(p.baseline);validateScore(p.enhanced);
    if(p.baseline.planted!==p.enhanced.planted||p.baseline.clean!==p.enhanced.clean)throw Error('Incompatible benchmark scores');
  }else throw Error('Unsupported evidence kind');
}
function canonical(value){
  if(Array.isArray(value))return value.map(canonical);
  if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort(cmp).map(k=>[k,canonical(value[k])]));
  return value;
}
const digest=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
export function buildLedger(source){
  if(source?.schema!==1||!Array.isArray(source.records))throw Error('Invalid ledger sources');
  const unique=new Map();
  for(const r of source.records){
    validateSource(r);
    const key=r.runId+':'+r.jobId,hash=digest(r);
    if(unique.has(key)&&unique.get(key).hash!==hash)throw Error('Conflicting evidence for same job');
    unique.set(key,{record:r,hash});
  }
  const sources=[...unique.values()].sort((a,b)=>a.record.runId-b.record.runId||a.record.jobId-b.record.jobId);
  const lessons=[];
  for(const c of catalog){
    const evidence=[];
    for(const {record:r,hash} of sources){
      if(r.kind!==c.kind)continue;
      let signals;
      if(r.kind==='benchmark'){
        const stillMissed=new Set(r.report.enhanced.missed.map(x=>x.id));
        signals=r.report.baseline.missed.filter(x=>x.outcome==='missed'&&x.id.startsWith(c.match)&&!stillMissed.has(x.id)).map(x=>x.id).sort(cmp);
      }else signals=[...new Set(r.report.findings.filter(x=>c.match.includes(x.rule)).map(x=>x.rule))].sort(cmp);
      if(signals.length)evidence.push({runId:r.runId,jobId:r.jobId,head:r.head,base:r.base,pr:r.pr,sourceHash:hash,signals});
    }
    if(!evidence.length)continue;
    const heads=new Set(evidence.map(x=>x.head));
    const prs=new Set(evidence.map(x=>x.pr));
    lessons.push({id:c.id,kind:c.kind,surface:c.surface,roles:[...c.roles],guidance:c.guidance,
      regressionReference:c.regression,classification:c.kind==='benchmark'?'synthetic-control-gap':'unclassified-observation',
      status:'proposed',rootCause:'unverified',reviewAuthorityVerified:false,policyAuthorized:false,
      evidence,distinctHeads:heads.size,distinctPRs:prs.size,independentIncidents:null,
      recurrence:c.kind==='observation'&&heads.size>1?'repeated-across-revisions':'not-established'});
  }
  return {schema:1,repository:REPO,mode:'advisory-learning',sourceCount:sources.length,
    sources:sources.map(({record:r,hash})=>({kind:r.kind,runId:r.runId,jobId:r.jobId,head:r.head,base:r.base,completedAt:r.completedAt,hash})),
    lessons,automaticPromotion:false,mergeAuthorized:false};
}
export function selectLessons(ledger,{role,surface,limit=6}={}){
  if(role!==undefined&&!ROLES.includes(role)||surface!==undefined&&!SURFACES.includes(surface)||!Number.isInteger(limit)||limit<1||limit>20)throw Error('Invalid lesson query');
  if(ledger?.mode!=='advisory-learning'||!Array.isArray(ledger.lessons))throw Error('Invalid ledger');
  return ledger.lessons.filter(x=>(!role||x.roles.includes(role))&&(!surface||x.surface===surface))
    .sort((a,b)=>b.distinctHeads-a.distinctHeads||cmp(a.id,b.id)).slice(0,limit);
}
