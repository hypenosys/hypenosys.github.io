'use strict';
// Candidate authorization adapter. No HTTP route or default policy.
const USER='https://api.github.com/user';
const MEMBERSHIP='https://api.github.com/user/memberships/orgs/hypenosys';
const ISSUER='https://api.github.com';
const PERMISSION='service-observation:read';
const LIMIT=65536;
const positive=v=>Number.isSafeInteger(v)&&v>0;
const denied=reason=>({state:'denied',reason});
function policyOf(value){
  if(!value||value.enabled!==true||!positive(value.organizationId)||
     !Array.isArray(value.allowedSubjects)||value.allowedSubjects.length===0||
     value.allowedSubjects.length>100||!value.allowedSubjects.every(positive)||
     new Set(value.allowedSubjects).size!==value.allowedSubjects.length) return null;
  return {organizationId:value.organizationId,allowedSubjects:new Set(value.allowedSubjects)};
}
async function boundedJSON(response){
  if(!/^application\/(?:json|vnd\.github\+json)(?:\s*;|$)/i.test(response.headers.get('content-type')||'')) throw Error('content type');
  if(!response.body)throw Error('missing body');
  const length=response.headers.get('content-length');
  if(length!==null&&(!/^\d+$/.test(length)||Number(length)>LIMIT))throw Error('length');
  const reader=response.body.getReader(), chunks=[];
  let size=0;
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>LIMIT)throw Error('response limit');
      chunks.push(value);
    }
    const bytes=new Uint8Array(size);let offset=0;
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
async function authorizeGithubViewer({workspace,authorization,readPolicy,fetcher=globalThis.fetch}={}){
  if(workspace!=='hypenosys')return denied('workspace_denied');
  // No anonymous, installation, service-account or cookie fallback.
  if(typeof authorization!=='string'||authorization.length>1024||
     !/^Bearer (?:ghp_|gho_|ghu_|github_pat_)[A-Za-z0-9_]+$/.test(authorization))return denied('authentication_required');
  try{
    const initial=policyOf(await readPolicy());
    if(!initial)return denied('policy_unavailable');
    const signal=AbortSignal.timeout(6000);
    const get=async url=>{
      const response=await fetcher(url,{method:'GET',redirect:'manual',cache:'no-store',
        credentials:'omit',signal,headers:{Authorization:authorization,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});
      signal.throwIfAborted();
      if(response.status!==200){await response.body?.cancel().catch(()=>{});return null;}
      const value=await boundedJSON(response);signal.throwIfAborted();return value;
    };
    const user=await get(USER);
    if(!user||user.type!=='User'||!positive(user.id))return denied('identity_unverified');
    if(!initial.allowedSubjects.has(user.id))return denied('permission_denied');
    const membership=await get(MEMBERSHIP);
    if(!membership||membership.state!=='active'||membership.user?.id!==user.id||
       membership.organization?.id!==initial.organizationId||
       membership.organization?.login?.toLowerCase()!=='hypenosys')return denied('membership_unverified');
    const latest=policyOf(await readPolicy());
    if(!latest||latest.organizationId!==initial.organizationId||!latest.allowedSubjects.has(user.id))
      return denied('permission_denied');
    signal.throwIfAborted();
    return {state:'authorized',issuer:ISSUER,subject:String(user.id),workspace:'hypenosys',permission:PERMISSION};
  }catch{return denied('authorization_unavailable');}
}
module.exports={authorizeGithubViewer};
