/* HypenOS 2.0 presentation model: pure selectors, no remote writes and no fake events.
 * Accepts only the tasks already authorized for the selected workspace.
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HypenOSModel = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  const finished = new Set(['OK', 'FIXED', 'DONE', 'COMPLETED', 'RESOLVED', 'CLOSED']);
  const priority = { CRITICAL: 0, MAJOR: 1, HIGH: 1, MEDIUM: 2, MINOR: 3, LOW: 3 };
  function text(v) { return String(v == null ? '' : v).trim(); }
  function status(t) { return text(t && (t.estado || t.status || 'Pending')).toUpperCase(); }
  function isDone(t) { return !!t && finished.has(status(t)); }
  function isObsolete(t) { return status(t) === 'OBSOLETE'; }
  function id(t) { return text(t && t.id); }
  function unresolvedDependencies(t, tasks) {
    if (!t || !Array.isArray(t.blocked_by)) return [];
    const byId = new Map((tasks || []).map(item => [id(item), item]));
    return [...new Set(t.blocked_by.map(text).filter(Boolean))]
      .filter(depId => !isDone(byId.get(depId)));
  }
  function stage(t, tasks) {
    if (isObsolete(t)) return 'obsolete';
    if (isDone(t)) return 'done';
    if (unresolvedDependencies(t, tasks).length || status(t) === 'BLOCKED') return 'blocked';
    if (status(t) === 'IN REVIEW' || status(t) === 'REVIEW' || status(t) === '?' ||
        t.jules_loop_estado === 'esperando_validacion') return 'review';
    if (status(t) === 'WORKING' || status(t) === 'IN PROGRESS') return 'working';
    return 'pending';
  }
  function ordered(tasks) {
    return (tasks || []).slice().sort((a,b) => {
      const diff=(priority[text(a.prioridad).toUpperCase()] ?? 4)-(priority[text(b.prioridad).toUpperCase()] ?? 4);
      return diff || ((Number(a.id) || 0)-(Number(b.id) || 0));
    });
  }
  function summary(tasks) {
    const output={pending:0,working:0,review:0,blocked:0,done:0,obsolete:0};
    (tasks || []).forEach(t=>{output[stage(t,tasks)]++;});
    return output;
  }
  function activity(tasks, max=12) {
    const entries = [];
    (tasks || []).forEach(t=>{
      (Array.isArray(t.change_log) ? t.change_log : []).forEach(e=>{
        if (!e || !e.timestamp || !Number.isFinite(Date.parse(e.timestamp))) return;
        entries.push({
          type:'change', taskId:id(t), title:text(t.title||t.titulo),
          when:e.timestamp, actor:text(e.author_login||e.author||'No registrado'),
          label:'Cambio '+text(e.field||'de tarea'),
          detail:text(e.new_value).slice(0,160)
        });
      });
    });
    return entries.sort((x,y)=>Date.parse(y.when)-Date.parse(x.when)).slice(0,Math.min(Math.max(max,0),100));
  }
  function safeArtifact(url) {
    if (typeof url !== 'string') return null;
    try {
      const u = new URL(url);
      const host=u.hostname.toLowerCase();
      if (u.protocol !== 'https:' || u.username || u.password ||
          !['github.com','forgejo.hypenosys.com'].includes(host)) return null;
      if (host === 'github.com' && !/^\/[^/]+\/[^/]+\/(pull|commit)\/[^/?#]+\/?$/.test(u.pathname)) return null;
      if (host !== 'github.com' && !/^\/[^/]+\/[^/]+\/(pulls|commit)\/[^/?#]+\/?$/.test(u.pathname)) return null;
      return u.href;
    } catch { return null; }
  }
  function taskArtifacts(t) {
    const artifacts = [];
    const sess=t.jules_session || {};
    const candidates=[
      t.pull_request_url, t.pr_url, sess.pr_url, sess.pull_request_url,
      ...(Array.isArray(t.external_links)?t.external_links.map(x=>x && x.url):[])
    ];
    const seen=new Set();
    for (const raw of candidates) {
      const link=safeArtifact(raw);
      if (link&&!seen.has(link)) {
        seen.add(link);
        artifacts.push({url:link, label:link.includes('/pull')?'PR referenciada (merge no verificado)':'Commit referenciado'});
      }
    }
    return artifacts;
  }
  function taskEvents(t) {
    const events=[];
    const created=text(t.created_at||t.fecha);
    if(created && Number.isFinite(Date.parse(created))) {
      events.push({when:created,actor:'Registro de tarea',label:'Fecha registrada',detail:'Fecha declarada en Hypenosys',kind:'metadata'});
    }
    (Array.isArray(t.change_log)?t.change_log:[]).forEach(e=>{
      if (!e || !e.timestamp || !Number.isFinite(Date.parse(e.timestamp)))return;
      events.push({when:e.timestamp,actor:text(e.author_login||e.author||'Sin autor'),
        label:text(e.field||'actualización'),detail:'Anterior: '+text(e.old_value).slice(0,90)+' · Nuevo: '+text(e.new_value).slice(0,90),kind:'change'});
    });
    (Array.isArray(t.comments)?t.comments:[]).forEach(e=>{
      if (!e || !e.timestamp || !Number.isFinite(Date.parse(e.timestamp)))return;
      events.push({when:e.timestamp,actor:text(e.author_login||'Sin autor'),label:'Nota de tarea',
        detail:text(e.body||'').slice(0,260),kind:'note'});
    });
    return events.sort((a,b)=>Date.parse(a.when)-Date.parse(b.when));
  }
  function taskHref(taskId,workspace) {
    const key=text(taskId);
    if(!/^[1-9]\d{0,14}$/.test(key)||typeof workspace!=='string'||!/^[a-z0-9-]+$/.test(workspace)||workspace==='personal')return null;
    return '/control/task-flow/?task='+encodeURIComponent(key)+'&workspace='+encodeURIComponent(workspace);
  }
  function selectTaskTarget(tasks,requested,requestedWorkspace,workspace){
    if(requestedWorkspace!==null&&requestedWorkspace!==workspace)return null;
    if(requested===null)return tasks[0]||null;
    const matches=tasks.filter(t=>id(t)===requested);
    return matches.length===1&&taskHref(requested,workspace)?matches[0]:null;
  }
  // Existing work items verified in the Hypenosys inventory; do not resolve
  // an identically numbered task from a different organization.
  const moduleSpecs={mission:[90,'Mission Control'],flow:[91,'Task Flow'],approvals:[92,'Approval Center'],agents:[93,'Agent Studio'],knowledge:[94,'Knowledge Graph'],organizations:[95,'Organization Hub'],sandbox:[96,'Sandbox Lab'],observatory:[97,'HAIS Observatory'],bridge:[98,'F3 — Bridge TC Projects']};
  function moduleTask(tasks,workspace,module){
    const spec=moduleSpecs[module];
    if(workspace!=='hypenosys'||!spec)return null;
    const matches=tasks.filter(t=>t.organizationId==='hypenosys'&&id(t)===String(spec[0])&&text(t.title||t.titulo).startsWith('[Ecosystem 2.0] '+spec[1]+' '));
    return matches.length===1?matches[0]:null;
  }
  function tcProjectReference(raw){
    if(typeof raw!=='string')return null;
    try{
      const u=new URL(raw);
      if(u.origin!=='https://dev.tc.hypenosys.com'||u.username||u.password||u.pathname!=='/dashboard/files'||u.hash)return null;
      const keys=[...u.searchParams.keys()];
      const key=u.searchParams.get('project');
      if(keys.length!==1||keys[0]!=='project'||!key||!/^[a-zA-Z0-9_-]{1,128}$/.test(key))return null;
      return {id:key,url:'https://dev.tc.hypenosys.com/dashboard/files?project='+encodeURIComponent(key)};
    }catch{return null;}
  }
  function tcProjectReferences(tasks){
    const found=new Map();
    for(const t of tasks){
      for(const entry of Array.isArray(t.external_links)?t.external_links:[]){
        const v=tcProjectReference(entry?.url);
        if(!v)continue;
        if(!found.has(v.id))found.set(v.id,{...v,taskIds:[]});
        const list=found.get(v.id).taskIds;if(!list.includes(id(t)))list.push(id(t));
      }
    }
    return [...found.values()].sort((a,b)=>a.id.localeCompare(b.id));
  }
  function pickerMessage(event,popup,nonce,expires,now){
    if(!popup||event?.source!==popup||event.origin!=='https://dev.tc.hypenosys.com'||!Number.isFinite(expires)||!Number.isFinite(now)||now>=expires)return null;
    if(typeof nonce!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(nonce))return null;
    const d=event.data;
    if(!d||typeof d!=='object'||Array.isArray(d)||Object.keys(d).sort().join(',')!=='nonce,projectId,type'||d.type!=='hypenosys.tc-project-reference.v1'||d.nonce!==nonce||typeof d.projectId!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(d.projectId))return null;
    return tcProjectReference('https://dev.tc.hypenosys.com/dashboard/files?project='+encodeURIComponent(d.projectId));
  }
  return { pickerMessage,taskHref,selectTaskTarget,moduleTask,tcProjectReference,tcProjectReferences,status, isDone, isObsolete, unresolvedDependencies, stage, ordered, summary, activity, safeArtifact, taskArtifacts, taskEvents };
});
