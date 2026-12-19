// R6: deterministic review recommendations derived from Git changes, never assignments.
import { execFileSync } from 'node:child_process';
import { route, surfacesFromPaths } from '../upstream/factory/lib/core.mjs';
import { buildLedger } from './learning.mjs';
const SHA=/^[a-f0-9]{40}$/;
const REPO='hypenosys/hypenosys.github.io';
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const int=n=>Number.isSafeInteger(n)&&n>=0;
const LEVEL=['low','medium','high'];
const ROLE_MAP={code:'code',qa:'qa',security:'security',privacy:'privacy',ux:'ux',ui:'ui',doubt:'skeptical',architecture:'architecture',performance:'performance'};
const RULES=[
  ['auth',/(?:^|\/)(?:auth(?:entication|orization)?|oauth|acl|permissions?|secrets?|tokens?|sessions?)(?:[\/._-]|$)|(?:^|\/)(?:github-api|jules-panel-auth|auth-config|gatekeeper)(?:[\/._-]|$)/i],
  ['api',/(?:^|\/)(?:api|functions|routes?|endpoints?|gateway|controllers?)(?:[\/._-]|$)|(?:api|client|bridge)\.[a-z]+$/i],
  ['data',/(?:^|\/)(?:migrations?|schema|database|postgres|sql|storage-db|_data|assets\/data)(?:[\/._-]|$)|\.(?:sql|sqlite|db)$/i],
  ['pii',/(?:^|\/)(?:privacy|privacidad|consent|cookies?|analytics|profiles?|team_profiles|gdpr)(?:[\/._-]|$)|(?:privacy|consent|analytics|profile)/i],
  ['infra',/(?:^|\/)(?:\.github\/workflows|infra|terraform|k8s|deploy|docker|compose|systemd|wrangler)(?:[\/._-]|$)|(?:^|\/)(?:Dockerfile|_headers|_config\.yml|CNAME)$/i],
  ['deps',/(?:^|\/)(?:package(?:-lock)?\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|Cargo\.(?:toml|lock)|Gemfile(?:\.lock)?|requirements[^/]*\.txt|pyproject\.toml|uv\.lock|go\.(?:mod|sum))$/i],
  ['ui',/\.(?:html?|css|scss|sass|jsx|tsx|vue|svelte|svg)$/i],
  ['ui',/(?:^|\/)(?:_includes|_layouts|_sass|pages)(?:\/|$)|(?:^|\/)(?:dashboard-(?:ui|kanban|modals|charts)|engineering-control|ecosystem-v2|global-header|ui-components)(?:[\/._-]|$)/i],
  ['perf',/(?:^|\/)(?:perf(?:ormance)?|cache|benchmark|benchmarks?|profiling|load-test)(?:[\/._-]|$)|(?:cache|metrics|performance)\.[a-z]+$/i],
  ['tests',/(?:^|\/)(?:_?tests?|__tests__|specs?|fixtures?|bench)(?:\/|$)|(?:[._-](?:test|spec)\.[a-z]+$)|(?:^|\/)test_/i],
  ['governance',/^(?:engineering\/(?:core\/|upstream\/|learning\/|[^/]+\.mjs)|\.github\/workflows\/engineering-|assets\/javascript\/(?:jules-pr-sync|jules-task-supervisor|task-engine|hypenosys-task-orchestrator)|CONTRIBUTING\.md|AGENTS\.md)/i],
  ['docs',/\.(?:md|markdown|rst|txt|adoc)$/i],
  ['logic',/\.(?:[cm]?js|tsx?|jsx|py|rb|rs|go|java|cpp|c|h|sh|ps1)$/i]
];
const CONTENT=[
  ['auth',/\b(?:Authorization|access_token|refresh_token|verifyToken|validateToken|isAdmin|hasPermission|password|jwt\.verify|setAuthCookie)\b/i],
  ['pii',/\b(?:email_address|phone_number|personal_data|user_email|consent|localStorage|trackingId|ip_address)\b/i],
  ['data',/\b(?:ALTER\s+TABLE|DROP\s+TABLE|CREATE\s+TABLE|DELETE\s+FROM|INSERT\s+INTO|UPDATE\s+[\w.]+\s+SET)\b/i],
  ['infra',/\b(?:continue-on-error|pull_request_target|permissions:|sudo|docker\s+(?:run|exec)|kubectl)\b/i],
  ['perf',/\b(?:EXPLAIN\s+ANALYZE|setInterval|Promise\.all|cache-control|createIndex)\b/i]
];
const HIGH=new Set(['auth','pii','infra','governance','unknown']);
const MEDIUM=new Set(['api','data','deps','perf']);
const SPECIAL={auth:['security'],api:['security'],data:['data','security','privacy'],pii:['privacy','security'],
  infra:['infrastructure','security'],deps:['security'],ui:['ui','ux'],perf:['performance'],tests:['qa'],governance:['architecture','skeptical','security'],unknown:['architecture','skeptical','security']};
const LEARNING={ci:['infra','governance'],code:['logic'],dependencies:['deps'],tests:['tests'],integration:['governance','unknown']};
function readGit(cwd,args){
  try{return new TextDecoder('utf-8',{fatal:true}).decode(execFileSync('git',['-c','core.quotePath=false',...args],{cwd,stdio:['ignore','pipe','pipe'],maxBuffer:24*1024*1024,timeout:30000}));}
  catch{throw Error('Git read failed or exceeded limits');}
}
function verify(cwd,sha){
  if(typeof sha!=='string'||!SHA.test(sha)||readGit(cwd,['cat-file','-t',sha]).trim()!=='commit')throw Error('Full commit SHA required');
}
function split0(raw){if(!raw)return [];if(!raw.endsWith('\0'))throw Error('Incomplete Git output');return raw.slice(0,-1).split('\0');}
const OPTIONS=['--no-ext-diff','--no-textconv','--no-renames','--no-color'];
function readChanges(cwd,from,head){
  const names=split0(readGit(cwd,['diff',...OPTIONS,'--name-status','-z',from,head,'--']));
  if(names.length%2)throw Error('Malformed name status');
  const changes=new Map();
  for(let i=0;i<names.length;i+=2){
    const [status,path]=names.slice(i,i+2);
    if(!/^[ADMT]$/.test(status)||!path||changes.has(path)||/[\x00-\x1f\x7f"\\]/.test(path)||path.trim()!==path)throw Error('Unsupported path or status');
    changes.set(path,{path,status,added:0,removed:0,binary:false,signals:[]});
  }
  const stat=split0(readGit(cwd,['diff',...OPTIONS,'--numstat','-z',from,head,'--']));
  if(stat.length!==changes.size)throw Error('Incomplete change statistics');
  const seen=new Set();
  for(const item of stat){
    const m=/^(-|\d+)\t(-|\d+)\t(.+)$/.exec(item);
    if(!m||!changes.has(m[3])||seen.has(m[3]))throw Error('Unmatched change statistics');
    seen.add(m[3]);const c=changes.get(m[3]);
    if(m[1]==='-'&&m[2]==='-')c.binary=true;
    else if(m[1]==='-'||m[2]==='-'||!int(Number(m[1]))||!int(Number(m[2])))throw Error('Invalid statistics');
    else{c.added=Number(m[1]);c.removed=Number(m[2]);}
  }
  // Inspect added AND removed lines; skip prose, vendored code and synthetic
  // test data for content heuristics only. Path routing still covers them.
  for(const c of changes.values()){
    if(c.binary||!c.added&&!c.removed||/\.(?:md|markdown|rst|txt|adoc|json)$/i.test(c.path)||
      /(?:^|\/)(?:_?tests?|fixtures?|bench|upstream)(?:\/|$)/i.test(c.path))continue;
    const patch=readGit(cwd,['--literal-pathspecs','diff',...OPTIONS,'--unified=0',from,head,'--',c.path]);
    const lines=patch.split('\n').filter(l=>/^[+-]/.test(l)&&!/^[-+]{3} /.test(l)).map(l=>l.slice(1));
    c.signals=CONTENT.filter(([,re])=>lines.some(l=>re.test(l))).map(([s])=>s);
  }
  return [...changes.values()];
}
export function recommend(changes,source){
  if(!Array.isArray(changes))throw Error('Invalid changes');
  const surfaceCounts=new Map(),riskReasons=new Set(),roles=new Map(),seen=new Set();
  const addRole=(role,reason)=>{if(!roles.has(role))roles.set(role,new Set());roles.get(role).add(reason);};
  let risk='low',lines=0,binaries=0,deleted=0,types=0;
  const raise=(level,why)=>{if(LEVEL.indexOf(level)>LEVEL.indexOf(risk))risk=level;riskReasons.add(why);};
  addRole('code','baseline-code-review');addRole('qa','baseline-test-review');
  for(const c of changes){
    if(!c||typeof c.path!=='string'||!c.path||seen.has(c.path)||!/^[ADMT]$/.test(c.status)||!int(c.added)||!int(c.removed)||typeof c.binary!=='boolean'||!Array.isArray(c.signals))throw Error('Invalid changed file');
    seen.add(c.path);lines+=c.added+c.removed;
    if(c.binary)binaries++;if(c.status==='D')deleted++;if(c.status==='T')types++;
    const surfaces=new Set([...RULES.filter(([,re])=>re.test(c.path)).map(([s])=>s),...surfacesFromPaths([c.path]).map(x=>x.surface),...c.signals.filter(s=>CONTENT.some(([k])=>k===s))]);
    if(!surfaces.size||c.binary||c.status==='T')surfaces.add('unknown');
    for(const s of surfaces){surfaceCounts.set(s,(surfaceCounts.get(s)||0)+1);if(HIGH.has(s))raise('high','surface:'+s);else if(MEDIUM.has(s))raise('medium','surface:'+s);}
  }
  if(lines>1000||changes.length>25)raise('high','large-change');
  else if(lines>250||changes.length>10)raise('medium','medium-change');
  if(deleted)raise('medium','deleted-paths');
  if(!changes.length)riskReasons.add('empty-change');
  const surfaces=[...surfaceCounts.keys()].sort(cmp);
  // Reuse upstream routing, including its risk-based architecture/security
  // recommendations. Ignore upstream model IDs: no provider is authorized.
  for(const r of route({risk,surfaces,type:'feature',pain:'low'})){
    if(ROLE_MAP[r.name])addRole(ROLE_MAP[r.name],'upstream-risk-surface-routing');
  }
  for(const s of surfaces)for(const role of SPECIAL[s]||[])addRole(role,'surface:'+s);
  // Independent review evidence isn't established by a recommendation or CI.
  addRole('skeptical','independent-evidence-not-verified');
  const ledger=buildLedger(source);
  const lessons=ledger.lessons.filter(l=>(LEARNING[l.surface]||[]).some(s=>surfaceCounts.has(s))||
    l.surface==='integration'&&riskReasons.has('large-change')).map(l=>({id:l.id,surface:l.surface,classification:l.classification,status:l.status}));
  for(const l of lessons){
    const target={ci:'infrastructure',code:'code',dependencies:'security',tests:'qa',integration:'architecture'}[l.surface];
    if(target)addRole(target,'advisory-lesson:'+l.id);
  }
  return {risk,riskReasons:[...riskReasons].sort(cmp),surfaces:surfaces.map(s=>({name:s,changedPaths:surfaceCounts.get(s)})),
    coverage:{changedPaths:changes.length,changedLines:lines,binaryFiles:binaries,deletedPaths:deleted,typeChanges:types},
    reviewers:[...roles].sort(([a],[b])=>cmp(a,b)).map(([role,reasons])=>({role,reasons:[...reasons].sort(cmp),assignment:'not-assigned',reviewState:'unverified'})),
    lessons,reviewAuthorityVerified:false,mergeAuthorized:false,taskCompletionAuthorized:false};
}
export function routeGit({cwd=process.cwd(),base,head,pr,source}){
  if(!Number.isSafeInteger(pr)||pr<1)throw Error('Valid PR number required');
  verify(cwd,base);verify(cwd,head);
  const bases=readGit(cwd,['merge-base','--all',base,head]).trim().split('\n');
  if(bases.length!==1)throw Error('Ambiguous merge base');
  const from=bases[0];verify(cwd,from);
  return {schema:1,mode:'review-recommendation',repository:REPO,pr,base,head,from,
    ...recommend(readChanges(cwd,from,head),source)};
}
