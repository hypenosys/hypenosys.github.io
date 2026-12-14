'use strict';
// Server-side composition candidate; no HTTP route, default source or policy.
// Dependencies must be trusted, server-owned bindings, never request inputs.
const {authorizeGithubViewer}=require('./github-viewer.cjs');
const {projectLabDeck}=require('./contract.cjs');
const unavailable=()=>({status:503,body:{error:'OBSERVATION_UNAVAILABLE'}});
const denied=()=>({status:403,body:{error:'ACCESS_DENIED'}});
const sameViewer=(a,b)=>a.state==='authorized'&&b.state==='authorized'&&
  a.issuer===b.issuer&&a.subject===b.subject&&a.workspace===b.workspace&&a.permission===b.permission;

function createObservationReader({readPolicy,readLabDeck,clock=Date.now,fetcher}={}){
  if(typeof readPolicy!=='function'||typeof readLabDeck!=='function'||typeof clock!=='function')
    throw Error('server-owned dependencies required');
  // No caller-selectable service, URL, command, upstream headers or adapter options.
  return async function read({workspace,authorization}={}){
    const authorize=()=>authorizeGithubViewer({workspace,authorization,readPolicy,fetcher});
    try{
      const first=await authorize();
      if(first.state!=='authorized')return denied();
      // The service adapter receives only a cancellation signal, never viewer credentials.
      // AbortSignal is cooperative: deployment must enforce an external hard deadline.
      const signal=AbortSignal.timeout(7000);
      let report;
      try{report=await readLabDeck(signal);signal.throwIfAborted();}
      catch{return unavailable();}
      const last=await authorize();
      if(!sameViewer(first,last))return denied();
      const projected=projectLabDeck(report,clock());
      if(projected.state==='unknown')return unavailable();
      return {status:200,body:projected};
    }catch{return unavailable();}
  };
}
module.exports={createObservationReader};
