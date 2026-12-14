'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {authorizeGithubViewer}=require('./github-viewer.cjs');
const token='Bearer gho_synthetic_fixture_only';
const allowed={enabled:true,organizationId:7,allowedSubjects:[42]};
const user={id:42,type:'User',login:'renamable'};
const member={state:'active',user:{id:42},organization:{id:7,login:'hypenosys'},role:'member'};
const reply=(body,status=200)=>Response.json(body,{status});
function setup({policy=allowed,identity=user,membership=member,responses,workspace='hypenosys',authorization=token}={}){
  const calls=[];
  const opts={workspace,authorization,readPolicy:typeof policy==='function'?policy:async()=>policy,
    fetcher:async(url,options)=>{calls.push({url,options});return responses?responses[calls.length-1]():reply(calls.length===1?identity:membership);}};
  return {calls,opts,run:()=>authorizeGithubViewer(opts)};
}
test('active exact numeric subject and membership with explicit policy',async()=>{
  const s=setup();assert.deepEqual(await s.run(),{state:'authorized',issuer:'https://api.github.com',subject:'42',workspace:'hypenosys',permission:'service-observation:read'});
  assert.deepEqual(s.calls.map(c=>c.url),['https://api.github.com/user','https://api.github.com/user/memberships/orgs/hypenosys']);
  for(const {options:o} of s.calls){assert.equal(o.method,'GET');assert.equal(o.redirect,'manual');assert.equal(o.credentials,'omit');assert.equal(o.cache,'no-store');assert.equal(o.headers.Authorization,token);}
});
test('disabled, missing or malformed policy denies before network',async()=>{
  for(const policy of [null,{enabled:false},{...allowed,allowedSubjects:[]},{...allowed,allowedSubjects:[42,42]},{...allowed,organizationId:'7'}]){
    const s=setup({policy});assert.equal((await s.run()).state,'denied');assert.equal(s.calls.length,0);
  }
});
test('other workspace and missing or service credentials denied before network',async()=>{
  for(const input of [{workspace:'hais'},{authorization:''},{authorization:'Bearer ghs_fixture'},{authorization:'Bearer monbt_fixture'},{authorization:'Bearer gho_a\nb'}]){
    const s=setup(input);assert.equal((await s.run()).state,'denied');assert.equal(s.calls.length,0);
  }
});
test('login and administrator role do not grant permission',async()=>{
  const s=setup({identity:{...user,id:43,site_admin:true},membership:{...member,role:'admin'}});
  assert.equal((await s.run()).reason,'permission_denied');assert.equal(s.calls.length,1);
});
test('rename does not change numeric subject',async()=>assert.equal((await setup({identity:{...user,login:'changed'}}).run()).state,'authorized'));
test('pending, mismatched subject or org deny',async()=>{
  for(const membership of [{...member,state:'pending'},{...member,user:{id:43}},{...member,organization:{id:8,login:'hypenosys'}},{...member,organization:{id:7,login:'other'}}])
    assert.equal((await setup({membership}).run()).reason,'membership_unverified');
});
test('provider failures and redirects deny without following',async()=>{
  for(const status of [301,401,403,429,503]){
    const s=setup({responses:[()=>reply({},status)]});assert.equal((await s.run()).state,'denied');assert.equal(s.calls.length,1);
  }
});
test('oversized or invalid provider response denies without raw content',async()=>{
  for(const response of [()=>reply({large:'x'.repeat(66000)}),()=>new Response('not json',{headers:{'Content-Type':'application/json'}}),()=>new Response('private fixture')]){
    const s=setup({responses:[response]});const result=await s.run();assert.deepEqual(result,{state:'denied',reason:'authorization_unavailable'});
  }
});
test('revoked explicit permission during lookup denies',async()=>{
  let reads=0;const s=setup({policy:async()=>++reads===1?allowed:{...allowed,allowedSubjects:[43]}});
  assert.equal((await s.run()).reason,'permission_denied');
});
test('provider or policy exception does not leak details',async()=>{
  const s=setup({responses:[()=>{throw Error('synthetic-secret');}]});assert.deepEqual(await s.run(),{state:'denied',reason:'authorization_unavailable'});
});
