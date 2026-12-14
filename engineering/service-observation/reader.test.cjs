'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createObservationReader}=require('./reader.cjs');
const at=Date.parse('2026-01-01T00:00:00.123Z');
const policy={enabled:true,organizationId:7,allowedSubjects:[42,43]};
const report={schema_version:1,source:'labdeck_core_health',scope:'local_authenticated_probe',
  observed_at:'2026-01-01T00:00:00.123Z',elapsed_ms:6,state:'ready',topics:13,
  fresh_topics:13,heartbeat_fresh:true,storage_ok:true};
const request={workspace:'hypenosys',authorization:'Bearer gho_synthetic_fixture'};
function setup({policyReader,source,clock,identity=()=>42,memberState=()=> 'active'}={}){
  let reads=0, calls=0, policyReads=0;const sequence=[];
  const fetcher=async url=>{
    calls++;sequence.push(url.endsWith('/user')?'identity':'membership');
    const id=identity(calls);
    return Response.json(url.endsWith('/user')?{id,type:'User'}:
      {state:memberState(calls),user:{id},organization:{id:7,login:'hypenosys'}});
  };
  const read=createObservationReader({readPolicy:async()=>{policyReads++;return policyReader?policyReader(policyReads):policy;},
    readLabDeck:async(...args)=>{reads++;sequence.push('source');assert.equal(args.length,1);assert.ok(args[0] instanceof AbortSignal);
      return source?source(args[0]):report;},clock:clock||(()=>at),fetcher});
  return {read,counts:()=>({reads,calls,policyReads}),sequence};
}
test('authorization brackets the only fixed source read',async()=>{
  const s=setup();const x=await s.read(request);
  assert.equal(x.status,200);assert.equal(x.body.state,'ready');
  assert.deepEqual(s.sequence,['identity','membership','source','identity','membership']);
  assert.deepEqual(s.counts(),{reads:1,calls:4,policyReads:4});
  assert.equal('subject' in x.body,false);assert.equal(JSON.stringify(x).includes('synthetic_fixture'),false);
});
test('anonymous and cross-workspace never reach source or provider',async()=>{
  for(const input of [{workspace:'hypenosys'},{...request,workspace:'hais'}]){
    const s=setup();assert.equal((await s.read(input)).status,403);
    assert.deepEqual(s.counts(),{reads:0,calls:0,policyReads:0});
  }
});
test('removed permission before source prevents read',async()=>{
  const s=setup({policyReader:()=>({...policy,allowedSubjects:[43]})});
  assert.equal((await s.read(request)).status,403);assert.equal(s.counts().reads,0);
});
test('revoked policy after source prevents response',async()=>{
  const s=setup({policyReader:n=>n<=2?policy:{...policy,enabled:false}});
  assert.deepEqual(await s.read(request),{status:403,body:{error:'ACCESS_DENIED'}});assert.equal(s.counts().reads,1);
});
test('membership loss after source prevents response',async()=>{
  const s=setup({memberState:n=>n<4?'active':'pending'});
  assert.equal((await s.read(request)).status,403);
});
test('changed authenticated subject after source prevents response even if allowed',async()=>{
  const s=setup({identity:n=>n<=2?42:43});
  assert.equal((await s.read(request)).status,403);
});
test('expiry is evaluated after final provider authorization',async()=>{
  let s; s=setup({clock:()=>{assert.equal(s.counts().calls,4);return at+11994;}});
  assert.deepEqual(await s.read(request),{status:503,body:{error:'OBSERVATION_UNAVAILABLE'}});
});
test('source error and malformed response never leak details',async()=>{
  for(const source of [()=>{throw Error('private-fixture');},()=>({...report,token:'private-fixture'})]){
    const s=setup({source});assert.deepEqual(await s.read(request),{status:503,body:{error:'OBSERVATION_UNAVAILABLE'}});
  }
});
test('valid degradation remains degradation',async()=>{
  const s=setup({source:()=>({...report,state:'degraded',fresh_topics:12})});
  const x=await s.read(request);assert.equal(x.status,200);assert.equal(x.body.state,'degraded');
});
test('no source or policy default',()=>assert.throws(()=>createObservationReader()));
