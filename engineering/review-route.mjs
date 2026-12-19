import { readFileSync } from 'node:fs';
import { routeGit } from './core/review-router.mjs';
try{
  const args=process.argv.slice(2);
  if(args.length!==3||!/^[1-9]\d{0,8}$/.test(args[0]))throw Error('Expected PR_NUMBER BASE_SHA HEAD_SHA');
  const source=JSON.parse(readFileSync(new URL('./learning/sources.json',import.meta.url),'utf8'));
  console.log(JSON.stringify(routeGit({pr:Number(args[0]),base:args[1],head:args[2],source}),null,2));
}catch{console.error('Review routing unavailable: invalid source, Git range or change data.');process.exitCode=1;}
