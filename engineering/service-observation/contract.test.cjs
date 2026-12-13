'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {projectLabDeck}=require('./contract.cjs');
// Synthetic unit fixtures only; never used by a deployed UI.
const time=Date.parse('2026-01-01T00:00:00.123Z');
const sample={schema_version:1,source:'labdeck_core_health',scope:'local_authenticated_probe',
  observed_at:'2026-01-01T00:00:00.123456+00:00',elapsed_ms:6,state:'ready',
  topics:13,fresh_topics:13,heartbeat_fresh:true,storage_ok:true};
test('real adapter shape with Python UTC precision',()=>{
  const x=projectLabDeck(sample,time);
  assert.equal(x.state,'ready');assert.equal(x.observed_at,'2026-01-01T00:00:00.123Z');
  assert.equal(Date.parse(x.expires_at),time+12000-6);
});
test('lease expires at boundary and does not preserve metrics',()=>{
  assert.equal(projectLabDeck(sample,time+11993).state,'ready');
  assert.deepEqual(projectLabDeck(sample,time+11994),{schema_version:1,service:'labdeck',scope:'local_authenticated_probe',state:'unknown',reason:'expired'});
});
test('future and impossible timestamps rejected',()=>{
  assert.equal(projectLabDeck(sample,time-1).reason,'invalid_clock');
  assert.equal(projectLabDeck({...sample,observed_at:'2026-02-30T00:00:00Z'},time).reason,'invalid_clock');
  assert.equal(projectLabDeck({...sample,observed_at:'2026-01-01T00:00:00.123456+01:00'},time).reason,'invalid_clock');
});
test('no extra fields or raw secret data',()=>{
  const x=projectLabDeck({...sample,token:'fixture-secret'},time);
  assert.equal(x.reason,'invalid_observation');assert.equal(JSON.stringify(x).includes('fixture-secret'),false);
});
test('ready requires complete valid metrics',()=>{
  for(const delta of [{fresh_topics:12},{storage_ok:false},{heartbeat_fresh:false},{topics:14},{elapsed_ms:7001},{fresh_topics:'13'},{source:'unknown'},{scope:'global'}])
    assert.equal(projectLabDeck({...sample,...delta},time).reason,'invalid_observation');
});
test('degraded never upgraded by projection',()=>{
  assert.equal(projectLabDeck({...sample,state:'degraded',fresh_topics:10},time).state,'degraded');
  assert.equal(projectLabDeck({...sample,state:'degraded',heartbeat_fresh:false},time).reason,'invalid_observation');
});
test('failure states stay distinct and exclude metrics',()=>{
  const {topics,fresh_topics,heartbeat_fresh,storage_ok,...root}=sample;
  for(const state of ['unavailable','auth_denied','auth_gate_unverified','contract_error']){
    const x=projectLabDeck({...root,state},time);assert.equal(x.state,state);assert.equal('topics' in x,false);
  }
  assert.equal(projectLabDeck({...sample,state:'auth_denied'},time).reason,'invalid_observation');
});
test('local credential error has no fabricated time',()=>{
  const x=projectLabDeck({schema_version:1,state:'local_credential_error'},time);
  assert.equal(x.reason,'credential_unavailable');assert.equal('observed_at' in x,false);
});
test('no trusted clock, malformed input or accidental data from other adapters',()=>{
  assert.throws(()=>projectLabDeck(sample,NaN));
  for(const bad of [null,[],{},'ready',{...sample,schema_version:2},{...sample,elapsed_ms:-1}])
    assert.equal(projectLabDeck(bad,time).reason,'invalid_observation');
});
