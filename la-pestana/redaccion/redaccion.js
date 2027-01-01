'use strict';
(function(){
  const q = id => document.getElementById(id);
  const fields = {title:'story-title',pitch:'story-pitch',draft:'story-draft',claim:'story-claim',source:'story-source',evidence:'story-evidence',stage:'story-stage',correction:'story-correction'};
  const stages = {pitch:'Propuesta',draft:'Borrador',verify:'Verificación',review:'Revisión',ready:'Lista para revisión externa'};
  const app = q('desk-app'), form=q('desk-form'), list=q('desk-list'), filter=q('desk-filter'), count=q('desk-count'), status=q('desk-status'), historyList=q('desk-history-list'), formTitle=q('desk-form-title');
  const newButton=q('desk-new'), exportButton=q('desk-export'), clearButton=q('desk-clear'), importInput=q('desk-import');
  if (![app,form,list,filter,count,status,historyList,formTitle,newButton,exportButton,clearButton,importInput,...Object.values(fields).map(q)].every(Boolean)) return;
  const seed = [
    {id:'DEMO-01',title:'¿Qué ocurre al cerrar una pestaña?',pitch:'Observar el uso de marcadores y pestañas sin atribuir hábitos a una población.',draft:'Un texto de trabajo sobre intención y atención.',claim:'La función de la pestaña puede confundirse con la de un marcador.',source:'Referencia de ejemplo: documentación pública del navegador (pendiente de seleccionar original).',evidence:'No verificada: ejemplo ficticio para ensayar el flujo.',stage:'verify',correction:'No presentar una generalización como resultado de un estudio.',history:[{at:'DEMO',stage:'verify',note:'Ejemplo inicial ficticio'}]},
    {id:'DEMO-02',title:'Inventario de botones prometedores',pitch:'Distinguir iconos, intenciones y acciones verificadas.',draft:'',claim:'',source:'',evidence:'',stage:'pitch',correction:'',history:[{at:'DEMO',stage:'pitch',note:'Ejemplo inicial ficticio'}]}
  ];
  let records = seed.map(r=>({...r,history:r.history.map(h=>({...h}))})), current=null, seq=0, dirty=false;
  const el=(tag,text,klass)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(klass)n.className=klass;return n};
  const get = id=>records.find(r=>r.id===id);
  function confirmDiscard(){return !dirty || window.confirm('Hay cambios sin guardar en esta pestaña. ¿Quieres descartarlos?')}
  function renderHistory(r){
    historyList.replaceChildren();
    for(const entry of r?.history??[]){historyList.appendChild(el('li',entry.at+' · '+stages[entry.stage]+' · '+entry.note));}
    if (!r?.history?.length) historyList.appendChild(el('li','Aún no hay cambios guardados.'));
  }
  function load(r,notice){
    current=r?.id??null;dirty=false;
    for(const [key,id] of Object.entries(fields))q(id).value=r?.[key]??(key==='stage'?'pitch':'');
    formTitle.textContent=r?'Editar '+r.id:'Nuevo expediente';
    status.textContent=notice??'';renderHistory(r);renderList();
  }
  function renderList(){
    list.replaceChildren();let visible=0;
    for(const r of records){
      if(filter.value!=='all' && r.stage!==filter.value)continue;visible++;
      const card=el('article','', 'desk-card'), title=el('h3',r.title), state=el('p',r.id+' · '+stages[r.stage], 'series'), pitch=el('p',r.pitch,'desk-card-summary'), button=el('button',current===r.id?'Editando':'Abrir '+r.id,'secondary');
      button.type='button';button.setAttribute('aria-label',(current===r.id?'Editando ':'Abrir ')+r.title);button.disabled=current===r.id;
      button.addEventListener('click',()=>{if(confirmDiscard()){load(r);q('story-title').focus()}});
      card.append(state,title,pitch,button);list.appendChild(card);
    }
    if(!visible)list.appendChild(el('p','No hay expedientes en este estado.'));
    count.textContent=visible+' visibles de '+records.length+' expedientes locales';
  }
  form.addEventListener('input',()=>{dirty=true});
  form.addEventListener('change',()=>{dirty=true});
  form.addEventListener('submit',ev=>{
    ev.preventDefault();const values={};for(const [key,id] of Object.entries(fields))values[key]=q(id).value.trim();
    if(!values.title||!values.pitch||!Object.hasOwn(stages,values.stage)){status.textContent='Completa título, pregunta y estado válidos.';return;}
    const orig=get(current), stamp=new Date().toISOString();
    if(values.stage==='ready'&&(!values.draft||!values.claim||!values.source||!values.evidence||!values.correction)){status.textContent='Para preparar revisión externa, completa texto, afirmación, fuente, resultado y nota de revisión.';return;}
    const next={id:orig?.id??'LP-LOCAL-'+String(++seq).padStart(3,'0'), ...values,history:[...(orig?.history??[]),{at:stamp,stage:values.stage,note:values.correction||'Sin nota adicional'}]};
    if(orig)records=records.map(r=>r.id===orig.id?next:r);else records=[...records,next];
    load(next,'Guardado localmente; no publicado. Exporta si vas a cerrar.');
  });
  newButton.addEventListener('click',()=>{if(confirmDiscard()){load(null);q('story-title').focus()}});
  clearButton.addEventListener('click',()=>{if(confirmDiscard()){load(get(current)??null,'Cambios sin guardar descartados.')}});
  filter.addEventListener('change',renderList);
  exportButton.addEventListener('click',()=>{
    if(dirty){status.textContent='Guarda la edición antes de exportar, o descártala.';return}
    const bundle={format:'la-pestana-local-v1',exportedAt:new Date().toISOString(),published:false,records};
    const url=URL.createObjectURL(new Blob([JSON.stringify(bundle,null,2)+'\n'],{type:'application/json'}));const a=el('a');a.href=url;a.download='la-pestana-expedientes.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    status.textContent='Descarga preparada; no se ha enviado información a ningún servidor.';
  });
  function validateBundle(input){
    if(!input||input.format!=='la-pestana-local-v1'||input.published!==false||!Array.isArray(input.records)||input.records.length>100)throw Error('Formato no admitido.');
    const limits={title:160,pitch:3000,draft:16000,claim:3000,source:3000,evidence:3000,stage:20,correction:3000}, ids=new Set();
    return input.records.map(r=>{
      if(!r||typeof r.id!=='string'||!/^DEMO-\d{2}$|^LP-LOCAL-\d{3,5}$/.test(r.id)||ids.has(r.id)||!Object.hasOwn(stages,r.stage)||!Array.isArray(r.history)||r.history.length>100)throw Error('Expediente no válido.');
      ids.add(r.id);const clean={id:r.id};
      for(const field of Object.keys(fields)){if(typeof r[field]!=='string'||r[field].length>limits[field])throw Error('Campo no válido.');clean[field]=r[field];}
      if(!clean.title.trim()||!clean.pitch.trim())throw Error('Falta el título o la pregunta.');
      clean.history=r.history.map(h=>{if(!h||typeof h.at!=='string'||h.at.length>40||!Object.hasOwn(stages,h.stage)||typeof h.note!=='string'||h.note.length>3000)throw Error('Historial no válido.');return {at:h.at,stage:h.stage,note:h.note};});
      if(clean.stage==='ready'&&(!clean.draft.trim()||!clean.claim.trim()||!clean.source.trim()||!clean.evidence.trim()||!clean.correction.trim()))throw Error('Faltan campos de revisión externa.');
      return clean;
    });
  }
  importInput.addEventListener('change',async()=>{
    const file=importInput.files?.[0];importInput.value='';if(!file)return;
    try{
      if(file.size>1024*1024)throw Error('Fichero demasiado grande.');
      const incoming=validateBundle(JSON.parse(await file.text()));
      if(!window.confirm('La importación reemplazará la mesa local, incluidas las ediciones no guardadas. ¿Continuar?'))return;
      records=incoming;seq=records.reduce((max,r)=>r.id.startsWith('LP-LOCAL-')?Math.max(max,Number(r.id.slice(9))):max,0);filter.value='all';load(null,'Expediente local recuperado, sin publicar.');
    }catch{status.textContent='No se ha importado: selecciona un JSON válido exportado por esta mesa (hasta 1 MB).';}
  });
  app.hidden=false;newButton.disabled=false;exportButton.disabled=false;load(null);
}());
