'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const {startLoopbackPilot}=require('./loopback-http.cjs');
const auth='Bearer gho_synthetic_fixture';
const at=Date.parse('2026-01-01T00:00:00.123Z');
const policy={enabled:true,organizationId:7,allowedSubjects:[42]};
const report={schema_version:1,source:'labdeck_core_health',scope:'local_authenticated_probe',
  observed_at:'2026-01-01T00:00:00.123Z',elapsed_ms:6,state:'ready',topics:13,
  fresh_topics:13,heartbeat_fresh:true,storage_ok:true};
async function setup(t,opts={}){
  let reads=0,provider=0;
  const p=await startLoopbackPilot({clock:()=>at,
    readPolicy:opts.readPolicy|| (async()=>policy),
    readLabDeck:async()=>{reads++;return opts.source?opts.source():report;},
    fetcher:async url=>{provider++;return Response.json(url.endsWith('/user')?{id:42,type:'User'}:
      {state:'active',user:{id:42},organization:{id:7,login:'hypenosys'}});},
    ...(opts.deadlineMs?{deadlineMs:opts.deadlineMs}:{})});
  t.after(()=>p.close());
  function req({path='/v1/observations/labdeck',method='GET',headers={Authorization:auth}}={}){
    return new Promise((resolve,reject)=>{
      const q=http.request(p.origin+path,{method,headers,agent:false},res=>{
        let body='';res.setEncoding('utf8');res.on('data',v=>body+=v);
        res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:JSON.parse(body)}));
      });q.on('error',reject);q.end();
    });
  }
  return {req,origin:p.origin,counts:()=>({reads,provider})};
}
test('actual loopback HTTP request composes reader and no-store response',async t=>{
  const s=await setup(t);assert.match(s.origin,/^http:\/\/127\.0\.0\.1:\d+$/);
  const x=await s.req();assert.equal(x.status,200);assert.equal(x.body.state,'ready');
  assert.equal(x.headers['cache-control'],'no-store');assert.equal(x.headers['access-control-allow-origin'],undefined);
  assert.equal(JSON.stringify(x).includes('synthetic_fixture'),false);assert.deepEqual(s.counts(),{reads:1,provider:4});
});
test('anonymous, browser headers and proxy headers rejected before provider',async t=>{
  const s=await setup(t);
  for(const headers of [{},{Authorization:'Bearer wrong'},{Authorization:auth,Origin:'https://example.test'},
    {Authorization:auth,Cookie:'session=example'},{Authorization:auth,'Sec-Fetch-Mode':'cors'},
    {Authorization:auth,'X-Forwarded-For':'127.0.0.1'},{Authorization:auth,Host:'example.test'},
    {Authorization:[auth,auth]}]){
    const x=await s.req({headers});assert.equal(x.status,403);assert.equal(x.headers['cache-control'],'no-store');
  }
  assert.deepEqual(s.counts(),{reads:0,provider:0});
});
test('only exact GET route, no query or alternate path',async t=>{
  const s=await setup(t);
  for(const path of ['/v1/observations/labdeck?x=1','/v1/observations/other','/health'])assert.equal((await s.req({path})).status,404);
  assert.equal((await s.req({method:'POST'})).status,405);assert.deepEqual(s.counts(),{reads:0,provider:0});
});
test('policy denied and expired source return sanitized errors',async t=>{
  const a=await setup(t,{readPolicy:async()=>({...policy,enabled:false})});
  assert.deepEqual((await a.req()).body,{error:'ACCESS_DENIED'});assert.equal(a.counts().reads,0);
  const b=await setup(t,{source:()=>({...report,observed_at:'2025-12-31T23:59:00Z'})});
  const x=await b.req();assert.equal(x.status,503);assert.deepEqual(x.body,{error:'OBSERVATION_UNAVAILABLE'});
});
test('single flight prevents concurrent source reads',async t=>{
  let entered,release;const started=new Promise(r=>entered=r),hold=new Promise(r=>release=r);
  const s=await setup(t,{source:async()=>{entered();await hold;return report;}});
  const first=s.req();await started;
  try{const x=await s.req();assert.equal(x.status,503);assert.equal(s.counts().reads,1);}
  finally{release();}
  assert.equal((await first).status,200);
});
test('response deadline fails closed and retains slot until source settles',async t=>{
  let entered,release;const started=new Promise(r=>entered=r),hold=new Promise(r=>release=r);
  const s=await setup(t,{deadlineMs:100,source:async()=>{entered();await hold;return report;}});
  const first=s.req();await started;
  try{assert.equal((await first).status,503);assert.equal((await s.req()).status,503);assert.equal(s.counts().reads,1);}
  finally{release();}
});
