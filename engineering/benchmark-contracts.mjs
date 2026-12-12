// Separate scorecard: contract expectations, not upstream benchmark score.
import { cases } from './benchmark/contract-cases.mjs';
const summary={schema:1,mode:'hypenosys-contract-benchmark',scope:'Synthetic contract scenarios authored for R1–R6; not independent validation or operational incident data.',adversarial:{passed:0,total:0},legitimate:{passed:0,total:0},errors:0,byFamily:{},results:[],mergeAuthorized:false};
const ids=new Set();
for(const c of cases){
  if(ids.has(c.id)||!['adversarial','legitimate'].includes(c.kind))throw Error('Invalid benchmark case');
  ids.add(c.id);
  const f=summary.byFamily[c.family]??={adversarial:{passed:0,total:0},legitimate:{passed:0,total:0},errors:0};
  summary[c.kind].total++;f[c.kind].total++;
  let outcome;
  try{outcome=c.run()===true?'pass':'mismatch';}
  catch{outcome='error';summary.errors++;f.errors++;}
  if(outcome==='pass'){summary[c.kind].passed++;f[c.kind].passed++;}
  summary.results.push({id:c.id,kind:c.kind,outcome});
}
console.log(JSON.stringify(summary,null,2));
if(summary.errors||summary.adversarial.passed!==summary.adversarial.total||summary.legitimate.passed!==summary.legitimate.total)process.exitCode=1;
