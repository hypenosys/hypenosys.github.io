/* Public engineering evidence only. No private telemetry or authentication forwarding. */
(function(factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else window.HypenOSServiceEvidence=factory();
})(function(){
  'use strict';
  const REPO='hypenosys/hypenosys.github.io';
  const API='https://api.github.com/repos/'+REPO;
  const BRANCH=API+'/branches/develop';
  const RUNS=API+'/actions/workflows/deploy-dev-pages.yml/runs?branch=develop&per_page=1';
  const TTL=60000;
  const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
  const timestamp=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(x)&&Number.isFinite(Date.parse(x));
  const pending=['TC','Monica / signer / relay','Matrix / IRC','Forgejo / n8n','HAIS','LabDeck','Paco / BoinaBot'];
  function normalize(branch,runs,now){
    if(branch?.name!=='develop'||!sha(branch.commit?.sha))throw Error('branch contract');
    if(!Number.isFinite(now)||!Array.isArray(runs?.workflow_runs)||runs.workflow_runs.length>1||
       !Number.isSafeInteger(runs.total_count)||runs.total_count<runs.workflow_runs.length||
       (runs.total_count>0&&runs.workflow_runs.length!==1))throw Error('run list contract');
    const head=branch.commit.sha;
    const run=runs.workflow_runs[0];
    if(!run)return {head,observedAt:now,deployment:null};
    if(run.name!=='Deploy Hypenosys Pages (dev)'||run.path!=='.github/workflows/deploy-dev-pages.yml'||
       run.head_branch!=='develop'||run.repository?.full_name!==REPO||run.head_repository?.full_name!==REPO||
       !sha(run.head_sha)||!Number.isSafeInteger(run.id)||run.id<=0||!timestamp(run.updated_at)||
       Date.parse(run.updated_at)>now+300000)throw Error('run identity');
    if(!['completed','queued','in_progress','requested','waiting','pending'].includes(run.status))throw Error('run status');
    if(run.status==='completed'?!['success','failure','cancelled','skipped','neutral','timed_out','action_required','stale','startup_failure'].includes(run.conclusion):run.conclusion!==null)throw Error('run conclusion');
    return {head,observedAt:now,deployment:{id:run.id,head:run.head_sha,status:run.status,
      conclusion:run.conclusion,updatedAt:run.updated_at,match:head===run.head_sha}};
  }
  function display(snapshot,now){
    if(!snapshot||!Number.isFinite(now)||now<snapshot.observedAt||now-snapshot.observedAt>=TTL)return 'stale';
    if(!snapshot.deployment)return 'no_run';
    if(snapshot.deployment.status!=='completed')return 'pending';
    if(snapshot.deployment.conclusion!=='success')return 'non_success';
    return snapshot.deployment.match?'exact_head_success':'other_head_success';
  }
  async function get(url,signal,fetcher){
    const res=await fetcher(url,{method:'GET',credentials:'omit',cache:'no-store',redirect:'error',
      referrerPolicy:'no-referrer',signal,headers:{Accept:'application/vnd.github+json'}});
    if(!res.ok)throw Error('public evidence unavailable');
    const reader=res.body?.getReader();
    if(!reader)throw Error('missing response stream');
    const decoder=new TextDecoder('utf-8',{fatal:true});
    let size=0,out='';
    try{
      while(true){
        const {done,value}=await reader.read();
        if(done)break;
        size+=value.byteLength;
        if(size>262144)throw Error('response limit');
        out+=decoder.decode(value,{stream:true});
      }
      out+=decoder.decode();
      return JSON.parse(out);
    }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
  }
  async function collect(signal,fetcher=fetch,clock=Date.now){
    // Re-read branch to reject a branch move during the observation.
    const before=await get(BRANCH,signal,fetcher);
    const runs=await get(RUNS,signal,fetcher);
    const after=await get(BRANCH,signal,fetcher);
    if(before?.name!==after?.name||before?.commit?.sha!==after?.commit?.sha)throw Error('branch moved');
    return normalize(after,runs,clock());
  }
  function mount(container,current){
    if(!current())return ()=>{};
    const doc=container.ownerDocument;
    const make=(tag,text,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;n.textContent=text;return n;};
    const detail=make('div','','eco-card');
    const message=make('p','Consultando evidencia pública de GitHub…','eco-small');
    message.setAttribute('role','status');
    detail.append(make('h3','Hypenosys · ingeniería, no runtime'),message);
    const extra=make('div','','eco-small');detail.append(extra);
    const registry=make('div','');
    for(const name of pending){
      const row=make('div','','eco-row');
      row.append(make('span',name),make('span','N/D · sin fuente autorizada en este panel','eco-tag'));
      registry.append(row);
    }
    container.append(make('p','No se comprueba disponibilidad de servicios, permisos remotos ni comunicación E2E. No hay un gateway privado conectado.','eco-small'),detail,registry);
    const controller=new AbortController();
    let expiry=null,closed=false;
    const timeout=setTimeout(()=>controller.abort(),8000);
    const active=()=>!closed&&container.isConnected&&current();
    const cleanup=()=>{closed=true;controller.abort();clearTimeout(timeout);clearTimeout(expiry);};
    const labels={no_run:'Sin ejecución de despliegue registrada',pending:'Última ejecución pendiente',
      non_success:'Última ejecución sin éxito',exact_head_success:'Workflow de despliegue PASS para el HEAD observado',
      other_head_success:'Workflow PASS para otro commit; HEAD actual no acreditado',stale:'Evidencia caducada; actualizar'};
    void collect(controller.signal).then(snapshot=>{
      if(!active())return;
      message.textContent=labels[display(snapshot,Date.now())];
      extra.append(make('p','HEAD develop: '+snapshot.head),make('p','Consultado: '+new Date(snapshot.observedAt).toISOString()));
      if(snapshot.deployment){
        const run=snapshot.deployment;
        extra.append(make('p','SHA de ejecución: '+run.head+' · '+run.updatedAt));
        const link=make('a','Abrir ejecución original');
        link.href='https://github.com/'+REPO+'/actions/runs/'+run.id;extra.append(link);
      }
      expiry=setTimeout(()=>{if(active()){message.textContent=labels.stale;extra.replaceChildren();}},Math.max(0,TTL-(Date.now()-snapshot.observedAt)));
    }).catch(()=>{if(active())message.textContent='N/D · evidencia GitHub no disponible o inválida';}).finally(()=>clearTimeout(timeout));
    return cleanup;
  }
  return {normalize,display,collect,mount,TTL};
});
