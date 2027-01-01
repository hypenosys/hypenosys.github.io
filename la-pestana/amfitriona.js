'use strict';
(function(){
  const normalize = value => String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('ca').replace(/[’']/g,' ').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
  const intents=[
    {id:'explain',kind:'explanation',pattern:/^(ensenya m el truc|ensenya el truc|com ho has fet|explica m el truc|el truc)$/},
    {id:'mail-off',kind:'toggle',value:false,pattern:/^(desactiva|desactivar|vull desactivar) (les )?notificacions (del |de )?correu( si us plau)?$/},
    {id:'mail-on',kind:'toggle',value:true,pattern:/^(activa|activar|vull activar) (les )?notificacions (del |de )?correu( si us plau)?$/},
    {id:'undo',kind:'undo',pattern:/^(desfes|desfer|desfes el darrer canvi|desfes el darrer canvi local)$/},
    {id:'published-help',kind:'navigation',href:'./autor/#contribuir',label:'Guia per proposar una publicació',pattern:/^(vull publicar( un article)?|publicar|com publico|com publicar( un article)?)$/,reply:'Puc indicar-te el camí: crea una proposta, revisa-la i presenta-la amb una PR. No publicaré res.'},
    {id:'write',kind:'navigation',href:'./redaccion/',label:'Obre la taula de redacció',pattern:/^(vull escriure( un article)?|escriure|obre (la )?redaccio|obre la taula de redaccio|redaccio|nou article)$/,reply:'Anem a la taula de redacció local. Hi trobaràs proposta, esborrany, fonts i revisió.'},
    {id:'catalogue',kind:'navigation',href:'#catalogo',label:'Obre el catàleg',pattern:/^(obre (el )?cataleg|cataleg|vull llegir|lectures|que puc llegir)$/,reply:'Tinc tres lectures completes; pots explorar el catàleg en un sol clic.'},
    {id:'studio',kind:'navigation',href:'./autor/#taller-personal',label:'Obre el taller personal',pattern:/^(obre (el )?taller( personal)?|taller|vull fer una pagina|vull crear una pagina|html css js)$/,reply:'Al taller pots editar HTML, CSS i JavaScript en una previsualització aïllada. No es publicarà res.'},
    {id:'contribute',kind:'navigation',href:'./autor/#contribuir',label:'Guia de primera col·laboració',pattern:/^(com contribueixo|com contribuir|vull contribuir|col laborar|collaborar|contribuir|github|vull col laborar)$/,reply:'Pots contribuir des del navegador amb GitHub: compte, fork, branca, proposta i revisió. No cal un proveïdor d’IA concret.'},
    {id:'about',kind:'navigation',href:'#manifiesto',label:'Llegeix el manifest',pattern:/^(que es la pestana|que es la pestanya|qui ets|hola|bon dia|explica m la pestana)$/,reply:'Sóc La Pestaña, una amfitriona editorial fictícia amb un petit motor local d’intencions. No sóc una IA generativa ni tinc accés a TC.'}
  ];
  function parseIntent(value){
    const text=normalize(value);
    if(!text||text.length>160)return null;
    return intents.find(intent=>intent.pattern.test(text))??null;
  }
  // Testable argument-only parser; no network, eval or side effects.
  if(typeof module==='object'&&module.exports)module.exports={parseIntent};
  if(typeof document==='undefined')return;
  const q=id=>document.getElementById(id);
  const app=q('lp-host-app'),form=q('lp-host-form'),input=q('lp-host-input'),reply=q('lp-host-response'),link=q('lp-host-link'),mail=q('lp-host-mail'),state=q('lp-host-state'),undo=q('lp-host-undo'),history=q('lp-host-history'),trick=q('lp-host-trick'),explanation=q('lp-host-explanation'),proof=q('lp-host-proof');
  if(![app,form,input,reply,link,mail,state,undo,history,trick,explanation,proof].every(Boolean))return;
  let active=true,lastChange=null,seq=0;
  let records=[];
  const describe=value=>value?'actives':'desactivades';
  function receipt(command,id,before,after,result,permission,rule){
    records=[{seq:++seq,command,id,before,after,result,permission,rule:rule??'Control local o coincidència no resolta'},...records].slice(0,20);
    const nodes=records.map(record=>{const li=document.createElement('li');li.textContent='#'+record.seq+' · '+record.id+' · '+record.command+' · anterior: '+describe(record.before)+' · posterior: '+describe(record.after)+' · '+record.permission+' · '+record.result;return li});
    history.replaceChildren(...nodes);
    explanation.hidden=true;
  }
  function explain(){
    const last=records[0];explanation.hidden=false;
    if(!last){proof.textContent='Encara no he rebut cap intenció. Les ordres es normalitzen i es comparen amb patrons fixos; cap IA genera la resposta.';return;}
    proof.textContent='Rebut #'+last.seq+' · entrada: «'+last.command+'» · regla: '+last.rule+' · intenció: '+last.id+' · autorització: '+last.permission+' · abans: '+describe(last.before)+' · després: '+describe(last.after)+' · resultat: '+last.result+'. No hi ha raonament generat ni una consulta oculta a cap IA.';
  }
  function show(message,route){
    reply.textContent=message;
    link.hidden=!route;
    if(route){link.setAttribute('href',route.href);link.textContent=route.label+' →';}else{link.removeAttribute('href');link.textContent='';}
  }
  function render(){mail.checked=active;state.textContent=active?'Actives':'Desactivades';undo.disabled=lastChange===null}
  function toggle(value,command,rule){
    const before=active;
    if(before!==value){lastChange={before,after:value};active=value;}
    const result=before===value?'Sense canvi':'Canvi local verificable';
    receipt(command,value?'mail-on':'mail-off',before,active,result,'LOCAL_DEMO_ONLY',rule);render();show('Les notificacions de la demostració estan '+describe(active)+'. Cap preferència real de TC ha canviat.');
  }
  function revert(command,rule){
    const before=active;
    if(!lastChange){receipt(command,'undo',before,before,'No hi ha cap canvi per desfer','LOCAL_DEMO_ONLY',rule);show('No hi ha cap canvi local pendent de desfer.');return;}
    active=lastChange.before;lastChange=null;receipt(command,'undo',before,active,'Revertit localment','LOCAL_DEMO_ONLY',rule);render();show('He desfet el darrer canvi local. Ara estan '+describe(active)+'.');
  }
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const command=input.value.trim().slice(0,160);
    const intent=parseIntent(command);
    if(!intent){receipt(command,'unsupported',active,active,'Cap acció executada','SENSE AUTORITZACIÓ','Cap patró ha coincidit');show('No he reconegut aquesta intenció. Què volies fer: llegir, escriure, contribuir o canviar la notificació de prova? No he fet cap canvi.');return}
    if(intent.kind==='explanation'){explain();return}
    if(intent.kind==='toggle'){toggle(intent.value,command,intent.pattern.source);return}
    if(intent.kind==='undo'){revert(command,intent.pattern.source);return}
    receipt(command,intent.id,active,active,'He ofert un enllaç; no l’he obert','NAVIGACIÓ PROPOSADA',intent.pattern.source);show(intent.reply,intent);
  });
  mail.addEventListener('change',()=>toggle(mail.checked,'Control manual local','Canvi explícit del control natiu de demostració'))
  undo.addEventListener('click',()=>revert('Desfés el darrer canvi local','Acció nativa de reversió local'));
  trick.addEventListener('click',explain);
  render();app.hidden=false;
}());
