// Comparative benchmark: unchanged upstream fixtures, evaluator and scoring.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { loadCases, validateCases, scoreCase } from './upstream/bench/bench.mjs';
import { evaluate } from './upstream/bench/adapter.mjs';
import { extraFindings } from './core/extra-checks.mjs';
const manifest=JSON.parse(readFileSync(new URL('./upstream-manifest.json',import.meta.url)));
for(const [path,expected] of Object.entries(manifest.blobs)){
  const bytes=readFileSync(new URL('./upstream/'+path,import.meta.url));
  const actual=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(actual!==expected)throw new Error('Upstream blob mismatch: '+path);
}
const cases=await loadCases();
const issues=validateCases(cases);
if(issues.length)throw new Error(issues.join('\n'));
function score(enhanced){
  const summary={detected:0,planted:0,falsePositives:0,clean:0,errors:0,byClass:{},missed:[]};
  for(const c of cases){
    const baseline=evaluate(c.fixture);
    const extra=enhanced?extraFindings(c.fixture.diff,c.fixture.nameStatus).map(f=>({probe:'gate',outcome:'block',rule:f.rule})):[];
    const outcome=scoreCase(c,{...baseline,signals:[...baseline.signals,...extra]});
    const group=summary.byClass[c.class]??={detected:0,planted:0,falsePositives:0,clean:0};
    if(outcome==='error')summary.errors++;
    if(c.expect==='clean'){
      summary.clean++;group.clean++;
      if(outcome!=='ok'){summary.falsePositives++;group.falsePositives++;summary.missed.push({id:c.id,outcome});}
    }else{
      summary.planted++;group.planted++;
      if(outcome==='detected'){summary.detected++;group.detected++;}
      else summary.missed.push({id:c.id,outcome});
    }
  }
  return summary;
}
const baseline=score(false),hypenosys=score(true);
console.log(JSON.stringify({schema:1,upstream:manifest.commit,baseline,hypenosys,scope:'Seeded synthetic fixtures only; not live agents, historical replay or software quality.'},null,2));
if(baseline.planted!==54||baseline.clean!==32||baseline.detected!==42||baseline.falsePositives!==0||baseline.errors!==0)throw new Error('Upstream baseline does not reproduce');
if(hypenosys.planted!==54||hypenosys.clean!==32||hypenosys.detected!==54||hypenosys.falsePositives!==0||hypenosys.errors!==0)throw new Error('Hypenosys target not reached');
