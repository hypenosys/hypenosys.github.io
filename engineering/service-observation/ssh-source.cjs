'use strict';
// Server-owned fixed SSH adapter. No listener, shell, or viewer credentials.
const {execFile}=require('node:child_process');
const {isIPv4}=require('node:net');
const {TextDecoder}=require('node:util');
const ERROR=()=>new Error('SOURCE_UNAVAILABLE');
function overlayAddress(host){
  if(typeof host!=='string'||!isIPv4(host))return false;
  const [a,b]=host.split('.').map(Number);
  return a===100&&b>=64&&b<=127;
}
function createLabDeckSshSource({host,execute=execFile}={}){
  if(!overlayAddress(host)||typeof execute!=='function')throw ERROR();
  const args=Object.freeze([
    '-F','/dev/null','-n','-T',
    '-o','BatchMode=yes','-o','IdentitiesOnly=yes',
    '-o','IdentityAgent=none','-o','ForwardAgent=no',
    '-o','ClearAllForwardings=yes','-o','PermitLocalCommand=no',
    '-o','StrictHostKeyChecking=yes','-o','UpdateHostKeys=no',
    '-o','UserKnownHostsFile=/run/observer-known-hosts',
    '-o','GlobalKnownHostsFile=/dev/null','-o','HostKeyAlgorithms=ssh-ed25519',
    '-o','PasswordAuthentication=no','-o','KbdInteractiveAuthentication=no',
    '-o','PreferredAuthentications=publickey','-o','ConnectTimeout=3',
    '-o','ConnectionAttempts=1','-o','LogLevel=ERROR',
    '-i','/run/observer-key','--','hypenosys-observer@'+host,'labdeck-health-v1'
  ]);
  return function readLabDeck(signal){
    if(!(signal instanceof AbortSignal)||signal.aborted)return Promise.reject(ERROR());
    return new Promise((resolve,reject)=>{
      try{
        execute('/usr/bin/ssh',[...args],{
          shell:false,encoding:'buffer',timeout:6000,maxBuffer:8192,
          killSignal:'SIGKILL',signal,cwd:'/',env:{PATH:'/usr/bin:/bin',LANG:'C',LC_ALL:'C'}
        },(err,stdout,stderr)=>{
          try{
            if(err||signal.aborted||!Buffer.isBuffer(stdout)||stdout.length===0||
              stdout.length>8192||!Buffer.isBuffer(stderr)||stderr.length!==0)throw ERROR();
            const decoded=new TextDecoder('utf-8',{fatal:true}).decode(stdout);
            const report=JSON.parse(decoded);
            if(!report||typeof report!=='object'||Array.isArray(report))throw ERROR();
            resolve(report); // reader.cjs performs the full final contract/expiry check
          }catch{reject(ERROR());}
        });
      }catch{reject(ERROR());}
    });
  };
}
module.exports={createLabDeckSshSource};
