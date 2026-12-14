'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createLabDeckSshSource}=require('./ssh-source.cjs');
const signal=()=>new AbortController().signal;
const host='100.64.0.10'; // synthetic test configuration, not a deployed host
function fixture({error=null,stdout=Buffer.from('{"schema_version":1}'),stderr=Buffer.alloc(0)}={}){
  const calls=[];
  const read=createLabDeckSshSource({host,execute:(file,args,options,callback)=>{
    calls.push({file,args,options});callback(error,stdout,stderr);
  }});
  return {read,calls};
}
test('fixed executable, identity, host pin, command and isolated child environment',async()=>{
  const {read,calls}=fixture();const s=signal();
  assert.deepEqual(await read(s),{schema_version:1});
  assert.equal(calls.length,1);const c=calls[0];
  assert.equal(c.file,'/usr/bin/ssh');
  assert.deepEqual(c.args.slice(-3),['--','hypenosys-observer@'+host,'labdeck-health-v1']);
  for(const a of ['StrictHostKeyChecking=yes','HostKeyAlgorithms=ssh-ed25519',
    'UserKnownHostsFile=/run/observer-known-hosts','GlobalKnownHostsFile=/dev/null',
    'IdentityAgent=none','ClearAllForwardings=yes','ForwardAgent=no',
    'PasswordAuthentication=no','KbdInteractiveAuthentication=no','UpdateHostKeys=no',
    '/run/observer-key','-n','-T'])assert.ok(c.args.includes(a),a);
  assert.equal(c.options.shell,false);assert.equal(c.options.signal,s);
  assert.equal(c.options.timeout,6000);assert.equal(c.options.maxBuffer,8192);
  assert.equal(c.options.killSignal,'SIGKILL');
  assert.deepEqual(c.options.env,{PATH:'/usr/bin:/bin',LANG:'C',LC_ALL:'C'});
});
test('configuration rejects non-overlay targets, DNS and option injection',()=>{
  for(const host of [undefined,'example.com','127.0.0.1','100.128.0.1','100.63.0.1','100.64.0.1 -o X','-oProxyCommand=x','::1']) {
    assert.throws(()=>createLabDeckSshSource({host}),/SOURCE_UNAVAILABLE/);
  }
});
test('invalid or pre-aborted signal does not start a child',async()=>{
  const f=fixture(),a=new AbortController();a.abort();
  for(const s of [undefined,{},a.signal])await assert.rejects(f.read(s),/SOURCE_UNAVAILABLE/);
  assert.equal(f.calls.length,0);
});
test('child error, timeout, nonzero exit and stderr do not leak',async()=>{
  for(const spec of [{error:Error('private detail')},{error:Object.assign(Error('timeout'),{killed:true})},
    {stderr:Buffer.from('private detail')}]){
    await assert.rejects(fixture(spec).read(signal()),e=>e.message==='SOURCE_UNAVAILABLE');
  }
});
test('invalid UTF-8, empty, oversized and invalid JSON are denied',async()=>{
  for(const stdout of [Buffer.alloc(0),Buffer.alloc(8193),Buffer.from([255]),Buffer.from('not json'),Buffer.from('[]'),Buffer.from('null'),Buffer.from('{} {}')]){
    await assert.rejects(fixture({stdout}).read(signal()),/SOURCE_UNAVAILABLE/);
  }
});
test('cancellation before completion denies otherwise valid data',async()=>{
  const a=new AbortController();
  const read=createLabDeckSshSource({host,execute:(_f,_a,_o,cb)=>{
    a.abort();cb(null,Buffer.from('{}'),Buffer.alloc(0));
  }});
  await assert.rejects(read(a.signal),/SOURCE_UNAVAILABLE/);
});
test('synchronous execution failure is sanitized',async()=>{
  const read=createLabDeckSshSource({host,execute:()=>{throw Error('private detail');}});
  await assert.rejects(read(signal()),e=>e.message==='SOURCE_UNAVAILABLE');
});
