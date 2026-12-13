// Read-only archived advisory handoff. No token, network, task inventory or dispatch.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const require=createRequire(import.meta.url);
const m=require('../assets/javascript/engineering-control-model.js');
const read=name=>JSON.parse(readFileSync(new URL('../assets/data/engineering/'+name,import.meta.url),'utf8'));
export function archivedHandoff(role){
  const payload=m.buildHandoff({role,coreRaw:read('pilot-snapshot.json'),extendedRaw:read('extended-snapshot.json')});
  return {...payload,delivery:'repository-pull-not-delivered'};
}
export function serialize(role){return JSON.stringify(archivedHandoff(role),null,2)+'\n';}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{
    const args=process.argv.slice(2);
    if(args.length!==1||!m.HANDOFF_ROLES.includes(args[0]))throw Error('Usage: node engineering/handoff.mjs paco|boinabot');
    process.stdout.write(serialize(args[0]));
  }catch{console.error('Handoff unavailable: invalid recipient or archived evidence.');process.exitCode=1;}
}
