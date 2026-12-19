// Reads versioned sources only. No remote writes or automatic policy promotion.
import { readFileSync } from 'node:fs';
import { buildLedger,selectLessons } from './core/learning.mjs';
try{
  const args=process.argv.slice(2),opts={};
  if(args.length%2)throw Error('Invalid query');
  for(let i=0;i<args.length;i+=2){
    const key={'--role':'role','--surface':'surface','--limit':'limit'}[args[i]];
    if(!key||Object.hasOwn(opts,key))throw Error('Invalid query');
    opts[key]=key==='limit'?Number(args[i+1]):args[i+1];
  }
  const ledger=buildLedger(JSON.parse(readFileSync(new URL('./learning/sources.json',import.meta.url),'utf8')));
  const result=args.length?{schema:1,mode:'advisory-query',repository:ledger.repository,filters:opts,lessons:selectLessons(ledger,opts),policyAuthorized:false,mergeAuthorized:false}:ledger;
  console.log(JSON.stringify(result,null,2));
}catch{console.error('Learning query unavailable: invalid source or filter.');process.exitCode=1;}
