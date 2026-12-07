// Read-only observation of Git objects. Never execute commands from a diff.
import { execFileSync } from 'node:child_process';
import { scanEngineeringDiff } from './extra-checks.mjs';

const SHA=/^[0-9a-f]{40}$/;
const LIMIT=16*1024*1024;
const OPTIONS=['--no-ext-diff','--no-textconv','--no-color','--no-renames'];
const LOCKS=['package-lock.json','npm-shrinkwrap.json','pnpm-lock.yaml','yarn.lock','bun.lock','bun.lockb'];
const DEP_FIELDS=['dependencies','devDependencies','optionalDependencies','peerDependencies'];
const git=(cwd,args)=>{
  try {
    return execFileSync('git',['-c','core.quotePath=false',...args],{cwd,encoding:'buffer',stdio:['ignore','pipe','pipe'],maxBuffer:LIMIT,timeout:30000});
  }catch{throw new Error('Git read failed or exceeded its limits');}
};
function decode(bytes){
  try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
  catch{throw new Error('Non-UTF-8 Git output');}
}
function verify(cwd,sha){
  if(typeof sha!=='string'||!SHA.test(sha))throw new Error('Full commit SHA required');
  if(decode(git(cwd,['cat-file','-t',sha])).trim()!=='commit')throw new Error('Not a commit');
}
function pathsFromStatus(text){
  if(!text)return [];
  if(!text.endsWith('\0'))throw new Error('Incomplete name-status data');
  const rows=text.slice(0,-1).split('\0');
  if(rows.length%2)throw new Error('Malformed name-status data');
  const paths=[];
  for(let i=0;i<rows.length;i+=2){
    const [status,path]=rows.slice(i,i+2);
    // Upstream diff parser cannot safely represent quoted/control paths.
    if(!/^[ADMT]$/.test(status)||!path||/[\x00-\x1f\x7f"\\]/.test(path)||path.trim()!==path)throw new Error('Unsupported Git status or path');
    paths.push({status,path});
  }
  return paths;
}
function jsonAt(cwd,sha,path){
  try{return JSON.parse(decode(git(cwd,['show',sha+':'+path])));}
  catch{return null;}
}
function canonicalDeps(manifest){
  if(!manifest||typeof manifest!=='object'||Array.isArray(manifest))return null;
  const obj={};
  for(const field of DEP_FIELDS){
    const deps=manifest[field]??{};
    if(typeof deps!=='object'||Array.isArray(deps)||Object.values(deps).some(v=>typeof v!=='string'))return null;
    obj[field]=Object.fromEntries(Object.entries(deps).sort(([a],[b])=>a<b?-1:a>b?1:0));
  }
  return JSON.stringify(obj);
}
function manifestSignals(cwd,from,to,paths){
  const found=[];let unreadable=0;
  for(const {status,path} of paths){
    if(status==='D'||!/(?:^|\/)package\.json$/.test(path))continue;
    const before=status==='A'?canonicalDeps({}):canonicalDeps(jsonAt(cwd,from,path));
    const after=canonicalDeps(jsonAt(cwd,to,path));
    if(before===null||after===null){unreadable++;continue;}
    if(before===after)continue;
    const root=path.slice(0,path.lastIndexOf('/')+1);
    // A changed lock is not proof of consistency; workspaces may use an ancestor lock.
    const changed=paths.some(x=>['A','M'].includes(x.status)&&LOCKS.includes(x.path.slice(root.length))&&x.path.startsWith(root));
    if(!changed)found.push({rule:'manifest-dependencies-without-local-lock-change',blocking:false,severity:'flag'});
  }
  return {found,unreadable};
}
export function observe({cwd=process.cwd(),base,head,range='merge-base'}){
  verify(cwd,base);verify(cwd,head);
  if(!['merge-base','direct'].includes(range))throw new Error('Unsupported range');
  const from=range==='direct'?base:decode(git(cwd,['merge-base',base,head])).trim();
  verify(cwd,from);
  const paths=pathsFromStatus(decode(git(cwd,['diff',...OPTIONS,'--name-status','-z',from,head,'--'])));
  const diff=decode(git(cwd,['diff',...OPTIONS,'--diff-algorithm=myers','--src-prefix=a/','--dst-prefix=b/','--unified=3',from,head,'--']));
  const nameStatus=paths.map(x=>x.status+'\t'+x.path).join('\n');
  const result=scanEngineeringDiff(diff,nameStatus);
  const manifests=manifestSignals(cwd,from,head,paths);
  const counts=new Map();
  for(const f of [...result.findings,...manifests.found]){
    // Only fixed rule identifiers and severities are exported, never raw diffs,
    // paths, values, messages or command output.
    if(typeof f.rule!=='string'||!/^[a-z0-9-]{1,100}$/.test(f.rule))throw new Error('Invalid rule identifier');
    const key=f.rule+':'+(f.blocking?'block':'flag');
    counts.set(key,(counts.get(key)||0)+1);
  }
  const findings=[...counts].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,count])=>{
    const [rule,severity]=k.split(':');return {rule,severity,count};
  });
  const numstat=decode(git(cwd,['diff',...OPTIONS,'--numstat','-z',from,head,'--']));
  const binaryFiles=numstat.split('\0').filter(s=>s.startsWith('-\t-\t')).length;
  return {schema:1,mode:'observe-only',base,head,from,range,
    coverage:{changedPaths:paths.length,parsedTextFiles:result.stats.files,binaryFiles,
      deletedPaths:paths.filter(x=>x.status==='D').length,unreadableManifests:manifests.unreadable},
    findings, findingCount:findings.reduce((n,f)=>n+f.count,0),
    mergeAuthorized:false};
}
export function observeHistory({cwd=process.cwd(),head,count=3}){
  verify(cwd,head);
  if(!Number.isInteger(count)||count<1||count>10)throw new Error('Invalid sample count');
  const commits=decode(git(cwd,['rev-list','--first-parent','--max-count='+String(count+1),head])).trim().split('\n');
  if(commits.length!==count+1)throw new Error('Insufficient first-parent history');
  return commits.slice(0,-1).map((sha,i)=>observe({cwd,base:commits[i+1],head:sha,range:'direct'}));
}
