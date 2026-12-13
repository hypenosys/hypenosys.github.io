'use strict';
// A pure validator, not an authorization boundary or a live source.
const ROOT = ['schema_version','source','scope','observed_at','elapsed_ms','state'];
const METRICS = ['topics','fresh_topics','heartbeat_fresh','storage_ok'];
const FAILURES = new Set(['unavailable','auth_denied','auth_gate_unverified','contract_error']);
const MAX_AGE_MS = 12000; // conservative display lease; no claim of continuous health
const MAX_PROBE_MS = 7000;
const exact = (obj,keys) => obj !== null && typeof obj === 'object' &&
  !Array.isArray(obj) && Object.keys(obj).length === keys.length &&
  keys.every(k=>Object.hasOwn(obj,k));
const integer = (v,lo,hi) => Number.isSafeInteger(v) && v>=lo && v<=hi;
function stamp(s) {
  // Python ISO UTC timestamps may have six fractional digits.
  const m=typeof s==='string' && /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,6}))?(?:Z|\+00:00)$/.exec(s);
  if(!m) return NaN;
  const normalized=m[1]+'.'+(m[2]||'').padEnd(3,'0').slice(0,3)+'Z';
  const ms=Date.parse(normalized);
  return Number.isFinite(ms)&&new Date(ms).toISOString()===normalized ? ms:NaN;
}
const unknown=(reason)=>({schema_version:1,service:'labdeck',scope:'local_authenticated_probe',state:'unknown',reason});
function projectLabDeck(report,nowMs) {
  if(!Number.isSafeInteger(nowMs)||nowMs<0) throw Error('trusted clock required');
  if(exact(report,['schema_version','state'])&&report.schema_version===1&&report.state==='local_credential_error')
    return unknown('credential_unavailable');
  const metrics=report?.state==='ready'||report?.state==='degraded';
  if(!exact(report,metrics?[...ROOT,...METRICS]:ROOT)||
    report.schema_version!==1||report.source!=='labdeck_core_health'||report.scope!=='local_authenticated_probe'||
    !(metrics||FAILURES.has(report.state))||!integer(report.elapsed_ms,0,MAX_PROBE_MS))
    return unknown('invalid_observation');
  if(metrics&&(!integer(report.topics,13,13)||!integer(report.fresh_topics,0,13)||
    typeof report.heartbeat_fresh!=='boolean'||typeof report.storage_ok!=='boolean'||
    (report.state==='ready'&&!(report.fresh_topics===13&&report.heartbeat_fresh&&report.storage_ok))||
    (!report.heartbeat_fresh&&report.storage_ok))) return unknown('invalid_observation');
  const at=stamp(report.observed_at);
  if(!Number.isFinite(at)||at>nowMs) return unknown('invalid_clock');
  // Age is measured conservatively from probe start, not receipt or render time.
  const expires=at-report.elapsed_ms+MAX_AGE_MS;
  if(nowMs>=expires) return unknown('expired');
  const output={schema_version:1,service:'labdeck',source:'labdeck_core_health',scope:'local_authenticated_probe',
    observed_at:new Date(at).toISOString(),expires_at:new Date(expires).toISOString(),
    state:report.state,elapsed_ms:report.elapsed_ms};
  if(metrics) for(const k of METRICS) output[k]=report[k];
  return output;
}
module.exports={projectLabDeck,MAX_AGE_MS};
