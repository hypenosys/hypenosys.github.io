/* Engineering Control pilot. Public GitHub reads only; shared identity gates UI. */
(function(){
  'use strict';
  if(document.body.dataset.ecoModule!=='engineering')return;
  const m=window.EngineeringControlModel,root=document.getElementById('eco-content'),status=document.getElementById('eco-loading');
  const reload=document.getElementById('eco-reload'),workspaceBadge=document.getElementById('eco-workspace');
  const labels={pass:'PASS',pending:'Pendiente',missing:'No encontrado','non-pass':'No PASS',failed:'Fallido',unverified:'No verificado'};
  let generation=0,controller=null;
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;};
  const link=(url,title)=>{const a=el('a',null,title);a.href=url;a.rel='noopener noreferrer';return a;};
  const date=t=>new Date(t).toLocaleString('es-ES');
  const short=s=>s.slice(0,12);
  function card(parent,title){const c=el('section','eco-card');c.append(el('h2',null,title));parent.append(c);return c;}
  function row(parent,left,right){const r=el('div','eco-row');r.append(typeof left==='string'?el('span',null,left):left,typeof right==='string'?el('span','eco-tag',right):right);parent.append(r);return r;}
  function text(parent,t){parent.append(el('p','eco-small',t));}
  function tag(state){return el('span','eco-tag'+(state==='pass'?' ok':' warn'),labels[state]||'No verificado');}
  function source(parent,s){text(parent,'Ejecución finalizada: '+date(s.completedAt)+' · Job '+s.jobId);parent.append(link(m.runUrl(s.runId),'Ver ejecución original')); }
  function renderLive(live){
    const c=card(root,'Estado actual del PR #'+m.PR);
    c.append(link(m.prUrl,'Abrir PR en GitHub'));
    if(!live){text(c,'GitHub no disponible, respuesta incompleta o límite de API. Estado actual no verificado.');return;}
    row(c,'HEAD',link(m.commitUrl(live.head),short(live.head)));
    row(c,'Base develop',link(m.commitUrl(live.base),short(live.base)));
    row(c,'Estado GitHub',live.merged?'Fusionado (según PR)':live.state==='closed'?'Cerrado sin merge':live.draft?'Borrador':'Abierto');
    row(c,'Checks observados con PASS',live.pass+'/'+live.rows.length);
    live.rows.forEach(r=>row(c,r.name,tag(r.state)));
    text(c,'Consulta pública al HEAD exacto. Los checks mostrados no equivalen a los requisitos de protección de rama ni a la validación completa R3.');
  }
  function renderSnapshot(s,live){
    const c=card(root,'Benchmark comparativo · captura de CI');
    const relation=m.snapshotRelation(s,live);
    c.append(el('p','eco-notice',relation==='same-sha'?'Captura del mismo HEAD y base; no es una consulta de resultados en tiempo real.':relation==='historical'?'Captura histórica: corresponde a otro HEAD o base. No valida el PR actual.':'Captura histórica: no se pudo contrastar con el HEAD actual.'));
    row(c,'Commit de la captura',link(m.commitUrl(s.head),short(s.head)));
    const grid=el('div','eco-grid');
    for(const [name,v] of [['Software Factory',s.baseline],['Hypenosys',s.enhanced]]){
      const k=el('div','eco-card');k.append(el('h3',null,name),el('strong','eco-kpi',v.detected+'/'+v.planted));
      text(k,'Falsos positivos en casos sintéticos: '+v.falsePositives+'/'+v.clean);grid.append(k);
    }
    c.append(grid);text(c,'Comparación de casos sintéticos originales; no mide calidad de agentes en producción.');source(c,s.sources.benchmark);
    const o=card(root,'Observación de cambios · captura de CI');
    row(o,'Archivos cambiados',String(s.paths));row(o,'Hallazgos (no clasificados)',String(s.findingCount));
    for(const f of s.findings)row(o,f.rule,f.severity+' · '+f.count);
    text(o,'Severidad del detector, no decisión de merge. Los hallazgos necesitan revisión.');
    for(const h of s.history)row(o,link(m.commitUrl(h.head),short(h.head)),h.paths+' archivos · '+h.count+' hallazgos');
    source(o,s.sources.observation);
    const e=card(root,'Evidencias R3 · captura de CI');
    text(e,'Capturada: '+date(s.evidenceAt)+'. Los estados reflejan ese instante, no las ejecuciones posteriores.');
    for(const w of s.evidence)row(e,w.runId?link(m.runUrl(w.runId),w.job):w.job,tag(w.state));
    source(e,s.sources.evidence);
  }
  function renderExtended(s,live){
    const overview=card(root,'R5–R7 · Captura de CI');
    const relation=m.snapshotRelation(s,live);
    text(overview,relation==='same-sha'?'Captura del mismo HEAD y base; no es una consulta en vivo.':relation==='historical'?'Captura R5–R7 histórica: otro HEAD o base. No valida el PR actual.':'Captura R5–R7 histórica: HEAD actual no verificado.');
    row(overview,'Commit de la captura R5–R7',link(m.commitUrl(s.head),short(s.head)));
    const l=card(root,'R5 · Collective Learning');
    row(l,'Fuentes registradas',String(s.learning.sourceCount));
    row(l,'Lecciones propuestas',String(s.learning.lessons.length));
    const controls=el('div','eco-actions');
    function selector(label,values){const select=el('select','eco-filter');select.setAttribute('aria-label',label);
      for(const [value,name] of [['','Todos'],...values.map(v=>[v,v])]){const opt=el('option',null,name);opt.value=value;select.append(opt);}controls.append(select);return select;}
    const role=selector('Filtrar lecciones por agente',m.ROLE_NAMES);
    const surface=selector('Filtrar lecciones por superficie',m.SURFACES);l.append(controls);
    const results=el('div');l.append(results);
    function draw(){results.replaceChildren();const items=m.filterLessons(s.learning.lessons,role.value,surface.value);
      text(results,items.length+' lecciones coincidentes');
      for(const v of items){
        const d=el('details','eco-row');const summary=el('summary',null,v.id+' · '+v.surface);d.append(summary);
        text(d,v.guidance);text(d,v.classification+' · Propuesta · '+v.distinctHeads+' revisiones; no son incidentes independientes.');
        for(const e of v.evidence)d.append(link(m.runUrl(e.runId),'Evidencia '+short(e.head)+' · '+e.runId));results.append(d);
      }
    }
    role.addEventListener('change',draw);surface.addEventListener('change',draw);draw();
    text(l,'Sin causas raíz verificadas, entrega automática a agentes ni promoción normativa.');source(l,s.sources.learning);
    const r=card(root,'R6 · Dynamic Agent Reviewers');
    row(r,'Riesgo estimado',s.routing.risk.toUpperCase());row(r,'Archivos y líneas',s.routing.paths+' / '+s.routing.lines);
    row(r,'Especialistas recomendados',String(s.routing.reviewers.length));
    for(const v of s.routing.reviewers){const d=el('details','eco-row');d.append(el('summary',null,v.role+' · Sin asignar'));text(d,v.reasons.join(' · '));r.append(d);}
    text(r,'Superficies detectadas (un archivo puede pertenecer a varias):');
    for(const v of s.routing.surfaces)row(r,v.name,String(v.changedPaths));
    text(r,'Recomendación heurística: ninguna revisión ejecutada o aprobada.');source(r,s.sources.routing);
    const c=card(root,'R7 · Benchmark de contratos');
    const grid=el('div','eco-grid');
    for(const [name,v] of [['Adversariales',s.contracts.adversarial],['Legítimos',s.contracts.legitimate]]){
      const k=el('div','eco-card');k.append(el('h3',null,name),el('strong','eco-kpi',v.passed+'/'+v.total));grid.append(k);
    }
    c.append(grid);row(c,'Errores de ejecución',String(s.contracts.errors));
    for(const v of s.contracts.families)row(c,v.name,v.adversarial.passed+'/'+v.adversarial.total+' adversariales · '+v.legitimate.passed+'/'+v.legitimate.total+' legítimos');
    text(c,'Escenarios sintéticos propios, no evaluación independiente ni comparación con Software Factory en R7.');source(c,s.sources.contracts);
  }
  async function get(url,signal){
    const r=await fetch(url,{method:'GET',credentials:'omit',cache:'no-store',redirect:'error',signal,headers:{Accept:'application/json'}});
    if(!r.ok)throw Error('Read failed');
    return r.json();
  }
  async function live(signal){
    const base='https://api.github.com/repos/'+m.REPO;
    const pr=await get(base+'/pulls/'+m.PR,signal);
    if(!/^[a-f0-9]{40}$/.test(pr?.head?.sha||''))throw Error('Invalid head');
    const all=[];
    for(let page=1;page<=5;page++){
      const data=await get(base+'/commits/'+pr.head.sha+'/check-runs?filter=all&per_page=100&page='+page,signal);
      if(!Array.isArray(data.check_runs)||!Number.isSafeInteger(data.total_count)||data.total_count<0)throw Error('Invalid checks');
      all.push(...data.check_runs);
      if(data.check_runs.length<100){
        if(all.length<data.total_count)throw Error('Incomplete checks');
        return m.liveModel(pr,all,await get(base+'/pulls/'+m.PR,signal));
      }
    }
    throw Error('Check limit exceeded');
  }
  async function load(){
    const seq=++generation;controller?.abort();controller=new AbortController();const signal=controller.signal;
    root.replaceChildren();root.hidden=true;status.hidden=false;status.dataset.state='loading';
    status.textContent='Verificando acceso al workspace Hypenosys…';workspaceBadge.textContent='Workspace: verificando…';
    reload.disabled=true;
    const current=()=>seq===generation&&!signal.aborted;
    try{
      const api=window.githubApi;
      if(!m||!api?.validateToken||!api?.getActiveWorkspace||!api?.fetchOrgMetaWithDualRead)throw Error('Sesión no disponible.');
      const login=await api.validateToken();if(!current())return;
      if(!login?.valid||!login.user?.isTeamMember||typeof login.user.login!=='string')throw Error('Acceso denegado: sesión de equipo requerida.');
      if(api.getActiveWorkspace()!=='hypenosys')throw Error('Selecciona el workspace Hypenosys para acceder al piloto.');
      const meta=await api.fetchOrgMetaWithDualRead('hypenosys');if(!current())return;
      if(!Array.isArray(meta?.content?.members)||!meta.content.members.some(x=>String(x?.handle||x).toLowerCase()===login.user.login.toLowerCase()))throw Error('Acceso denegado: membresía no verificada.');
      status.textContent='Consultando GitHub y captura de CI…';
      const results=await Promise.allSettled([live(signal),get(root.dataset.snapshotUrl,signal).then(m.readSnapshot),get(root.dataset.extendedUrl,signal).then(m.readExtended)]);
      if(!current())return;
      if(api.getActiveWorkspace()!=='hypenosys')throw Error('Workspace cambiado; actualiza la vista.');
      workspaceBadge.textContent='hypenosys';const l=results[0].status==='fulfilled'?results[0].value:null;
      renderLive(l);
      if(results[1].status==='fulfilled')renderSnapshot(results[1].value,l);
      else text(card(root,'Captura de CI no disponible'),'No se pudo validar la captura. No se muestran métricas de sustitución.');
      if(results[2].status==='fulfilled')renderExtended(results[2].value,l);
      else text(card(root,'Captura R5–R7 no disponible'),'No se pudo validar la captura ampliada.');
      const safety=card(root,'Autoridad y límites');
      text(safety,'Solo lectura. Revisión independiente, vínculo de tarea, protección de rama y despliegue no certificados por esta vista. No autoriza merge ni cierre de tarea.');
      root.hidden=false;status.hidden=true;
    }catch(error){if(current()){root.replaceChildren();root.hidden=true;status.dataset.state='error';status.textContent=error.message||'Acceso no disponible.';}}
    finally{if(current())reload.disabled=false;}
  }
  reload.addEventListener('click',()=>void load());
  window.addEventListener('workspaceChanged',()=>void load());
  void load();
})();
