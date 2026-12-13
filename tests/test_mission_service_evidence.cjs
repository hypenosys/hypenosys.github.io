const test=require('node:test');
const assert=require('node:assert/strict');
const m=require('../assets/javascript/mission-service-evidence.js');
const now=Date.parse('2026-12-13T23:00:00Z'),head='a'.repeat(40);
const repo='hypenosys/hypenosys.github.io';
const branch={name:'develop',commit:{sha:head}};
const run={name:'Deploy Hypenosys Pages (dev)',path:'.github/workflows/deploy-dev-pages.yml',
  head_branch:'develop',repository:{full_name:repo},head_repository:{full_name:repo},head_sha:head,
  id:123,status:'completed',conclusion:'success',updated_at:'2026-12-13T22:00:00Z'};
const list=(r=run)=>({total_count:1,workflow_runs:[r]});
test('exact SHA success is engineering evidence only',()=>{
  const snap=m.normalize(branch,list(),now);
  assert.equal(m.display(snap,now),'exact_head_success');
  assert.equal(m.display(snap,now+m.TTL),'stale');
  assert.equal(m.display(snap,now-1),'stale');
});
test('other commit is not current deployment',()=>assert.equal(m.display(m.normalize(branch,list({...run,head_sha:'b'.repeat(40)}),now),now),'other_head_success'));
test('failures and pending are separate',()=>{
  assert.equal(m.display(m.normalize(branch,list({...run,conclusion:'failure'}),now),now),'non_success');
  assert.equal(m.display(m.normalize(branch,list({...run,status:'in_progress',conclusion:null}),now),now),'pending');
});
test('empty list is not proof of failure',()=>assert.equal(m.display(m.normalize(branch,{total_count:0,workflow_runs:[]},now),now),'no_run'));
test('reject invalid identity and malformed contract',()=>{
  for(const bad of [{...run,path:'other.yml'},{...run,head_repository:{full_name:'wrong/repo'}},{...run,id:1.5},
    {...run,head_branch:'master'},{...run,head_sha:'x'},{...run,conclusion:null},{...run,updated_at:'bad'}]){
    assert.throws(()=>m.normalize(branch,list(bad),now));
  }
  assert.throws(()=>m.normalize({name:'master',commit:{sha:head}},list(),now));
  assert.throws(()=>m.normalize(branch,{total_count:1,workflow_runs:[]},now));
});
test('fixed credential-free requests and branch stability',async()=>{
  const urls=[],values=[branch,list(),branch];
  const fetcher=async(url,opts)=>{
    urls.push(url);assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');
    assert.equal(opts.referrerPolicy,'no-referrer');assert.equal(opts.headers.Authorization,undefined);
    return new Response(JSON.stringify(values.shift()));
  };
  assert.equal(m.display(await m.collect(new AbortController().signal,fetcher,()=>now),now),'exact_head_success');
  assert.deepEqual(urls,[
    'https://api.github.com/repos/'+repo+'/branches/develop',
    'https://api.github.com/repos/'+repo+'/actions/workflows/deploy-dev-pages.yml/runs?branch=develop&per_page=1',
    'https://api.github.com/repos/'+repo+'/branches/develop']);
});
test('branch move rejects evidence',async()=>{
  const values=[branch,list(),{...branch,commit:{sha:'b'.repeat(40)}}];
  await assert.rejects(m.collect(new AbortController().signal,async()=>new Response(JSON.stringify(values.shift())),()=>now));
});
test('HTTP error and oversize response reject',async()=>{
  await assert.rejects(m.collect(new AbortController().signal,async()=>new Response('',{status:403}),()=>now));
  await assert.rejects(m.collect(new AbortController().signal,async()=>new Response('x'.repeat(262145)),()=>now));
});
