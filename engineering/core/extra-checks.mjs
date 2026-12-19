// Hypenosys additions: pure, narrow syntactic checks, not a general parser.
import { parseDiff, changedPaths, scanDiff } from '../upstream/factory/lib/core.mjs';
const prose = p => /\.(?:md|markdown|rst|adoc|txt)$/i.test(p);
const workflow = p => /^\.github\/workflows\/[^/]+\.ya?ml$/i.test(p);
const js = p => /\.(?:[cm]?js|jsx|tsx?)$/i.test(p);
const comment = s => /^(?:\/\/|#|\/\*|\*)/.test(s.trim());
const entry = (rule,file,line) => ({kind:'hypenosys',rule,file,...(line===undefined?{}:{line}),severity:'block',blocking:true});
export function extraFindings(diff,nameStatus='') {
  const files=parseDiff(diff);
  const paths=new Set(changedPaths(nameStatus));
  for (const f of files) paths.add(f.path);
  const result=[];
  // A deleted backup is a cleanup, not new debris.
  for (const row of String(nameStatus).split(/\r?\n/)) {
    const [status,...names]=row.split('\t');
    const p=names.at(-1);
    if (/^[AMRC]/.test(status)&&p&&/\.(?:orig|rej)$/i.test(p)) result.push(entry('merge-debris-file',p));
  }
  for(const f of files) {
    const p=f.path;
    if(prose(p)) continue;
    const add=f.added.map(l=>l.text).join('\n');
    for(const {n,text} of f.added) {
      const t=text.trim();
      if(/^(?:<{7}(?:\s|$)|={7}$|>{7}(?:\s|$))/.test(t)) result.push(entry('merge-conflict-marker',p,n));
      if(comment(t)) continue;
      if(js(p)&&/^debugger\s*;?\s*(?:\/\/.*)?$/.test(t)) result.push(entry('debugger-statement',p,n));
      if(workflow(p)&&/^continue-on-error\s*:\s*true(?:\s*#.*)?$/i.test(t)) result.push(entry('ci-continue-on-error',p,n));
      if(workflow(p)&&/\|\|\s*(?:true|:)(?:\s*(?:#.*)?)$/.test(t)&&/\b(?:npm\s+(?:test|run)|pnpm|yarn|pytest|cargo\s+test|node\s+--test|make\s+test)\b/.test(t)) result.push(entry('ci-swallowed-failure',p,n));
      if((workflow(p)||/(?:^|\/)package\.json$/.test(p)||/\.sh$/.test(p))&&/\bgit\s+(?:push|commit|merge)\b[^"'\n]*\s--no-verify(?:[\s"',;]|$)/.test(t)) result.push(entry('git-hook-bypass',p,n));
      if(js(p)&&/^throw\s+new\s+Error\s*\(\s*(['"])not implemented[.!]?\1\s*\)\s*;?\s*$/i.test(t)) result.push(entry('unimplemented-js',p,n));
      if(/\.py$/i.test(p)&&/^raise\s+NotImplementedError(?:\s*\([^)]*\))?\s*$/.test(t)) result.push(entry('unimplemented-python',p,n));
      if(/\.rs$/i.test(p)&&/^(?:todo|unimplemented)!\s*\([^)]*\)\s*;?\s*$/.test(t)) result.push(entry('unimplemented-rust',p,n));
    }
    const root=p.includes('/')?p.slice(0,p.lastIndexOf('/')+1):'';
    if(/(?:^|\/)package\.json$/.test(p)) {
      // Only a visible dependency section plus an entry. Partial hunks need semantic comparison.
      const depHeader=/"(?:dependencies|devDependencies|optionalDependencies|peerDependencies)"\s*:\s*\{/;
      const versionEntry=/^\s*"[^"]+"\s*:\s*"[^"]+"\s*,?\s*$/m;
      const lockChanged=['package-lock.json','npm-shrinkwrap.json','pnpm-lock.yaml','yarn.lock','bun.lock','bun.lockb'].some(n=>paths.has(root+n));
      if(depHeader.test(add)&&versionEntry.test(add)&&!lockChanged) result.push(entry('npm-lock-not-updated',p));
    }
    if(/(?:^|\/)Cargo\.toml$/.test(p)&&/^\s*\[(?:[\w.-]+\.)?(?:dependencies|dev-dependencies|build-dependencies)\]\s*$/m.test(add)&&/^\s*[\w-]+\s*=/m.test(add)&&!paths.has(root+'Cargo.lock')) result.push(entry('cargo-lock-not-updated',p));
  }
  return result;
}
export function scanEngineeringDiff(diff,nameStatus,config) {
  const base=scanDiff(diff,nameStatus,config),extra=extraFindings(diff,nameStatus);
  return {...base,findings:[...base.findings,...extra],blocking:base.blocking||extra.some(x=>x.blocking)};
}
