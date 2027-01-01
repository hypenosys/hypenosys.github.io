'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8');

function staticContract(){
  const homepage=read('index.html');
  assert.match(homepage,/La Pestaña · Ficción editorial/);
  assert.match(homepage,/href="\{\{ '\/la-pestana\/' \| relative_url \}\}"/);
  for(const [file,route] of [['la-pestana/index.html','/la-pestana/'],['la-pestana/redaccion/index.html','/la-pestana/redaccion/'],['la-pestana/autor/index.html','/la-pestana/autor/'],['la-pestana/axlfc/index.html','/la-pestana/axlfc/'],['la-pestana/comenca/index.html','/la-pestana/comenca/']]){
    const html=read(file);
    assert.ok(html.includes('permalink: '+route));
    assert.match(html,/<html lang="ca">/);
    assert.match(html,/<main id="contenido" tabindex="-1"[^>]*>/);
    assert.match(html,/<a class="skip" href="#contenido">/);
    assert.match(html,/<meta name="viewport"/);
    assert.match(html,/<meta name="robots" content="noindex">/);
    const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(new Set(ids).size,ids.length,file+' IDs únicos');
    for(const [,anchor] of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(anchor),file+': ancla '+anchor);
    for(const [,id] of html.matchAll(/<label[^>]*for="([^"]+)"/g))assert.ok(ids.includes(id),file+': etiqueta '+id);
    assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1);
    assert.doesNotMatch(html,/<(?:script|iframe)[^>]+src="https?:/);
    assert.doesNotMatch(html,/<form[^>]+(?:action|method)=/);
  }
  const main=read('la-pestana/index.html');
  assert.equal((main.match(/class="book-card"/g)||[]).length,3);
  assert.equal((main.match(/class="reading"/g)||[]).length,3);
  assert.match(main,/ficció editorial/i);
  assert.match(main,/href="\.\/redaccion\/"/);
  assert.match(main,/href="\.\/autor\/"/);
  const start=read('la-pestana/comenca/index.html');assert.match(start,/https:\/\/github\.com\/signup/);assert.match(start,/https:\/\/github\.com\/login/);assert.match(start,/https:\/\/github\.com\/hypenosys\/hypenosys\.github\.io\/fork/);assert.doesNotMatch(start,/<(?:script|iframe|form)\b/);assert.match(main,/href="\.\/comenca\/"/);const ax=read('la-pestana/axlfc/index.html');assert.match(main,/href="\.\/axlfc\/"/);assert.match(ax,/href="https:\/\/github\.com\/Axlfc\/RuneScript"/);assert.match(ax,/href="https:\/\/github\.com\/Axlfc\/UE5-python"/);assert.match(ax,/href="https:\/\/github\.com\/Axlfc\/afaces_web"/);assert.doesNotMatch(ax,/<(?:script|iframe|form)\b/);assert.match(read('la-pestana/axlfc/axlfc.css'),/@media\(max-width:650px\)/);const author=read('la-pestana/autor/index.html');assert.match(author,/href="\.\.\/axlfc\/"/);
  assert.match(author,/La teva primera col·laboració en cinc passos/);
  assert.match(author,/github\.com\/signup/);
  assert.match(author,/github\.com\/hypenosys\/hypenosys\.github\.io\/fork/);
  assert.match(author,/pull request<\/a> a <code>hypenosys\/hypenosys\.github\.io:develop/);
  assert.match(author,/<iframe[^>]+title="[^"]+"[^>]+sandbox="allow-scripts"[^>]+referrerpolicy="no-referrer"/);
  assert.doesNotMatch(author,/allow-same-origin|allow-top-navigation|allow-popups|allow-forms/);
  for(const s of ['la-pestana/editorial.js','la-pestana/amfitriona.js','la-pestana/redaccion/redaccion.js','la-pestana/autor/autor.js']){
    const src=read(s);
    assert.doesNotThrow(()=>new vm.Script(src));
    assert.doesNotMatch(src,/\b(?:fetch|XMLHttpRequest|localStorage|sessionStorage|document\.cookie)\s*\(?/);
    assert.doesNotMatch(src,/\.innerHTML\s*=/);
  }
  const css=read('la-pestana/editorial.css');
  assert.match(css,/:focus-visible/);assert.match(css,/@media\(max-width:650px\)/);assert.match(css,/@media print/);
}
function node(initial={}){
  return Object.assign({value:'',hidden:false,disabled:false,dataset:{},attrs:{},events:{},children:[],
    addEventListener(type,fn){this.events[type]=fn},
    setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},append(...nodes){this.children.push(...nodes)},appendChild(n){this.children.push(n)},
    replaceChildren(...nodes){this.children=nodes},focus(){this.focused=true},click(){this.clicked=true},remove(){},
    emit(type){return this.events[type]?.({currentTarget:this,target:this,preventDefault(){}})}
  },initial);
}
function fixture(ids,selectors={},overrides={}){
  const n=Object.fromEntries(ids.map(id=>[id,node()]));
  const blobs=[],body=node();
  const context={document:{getElementById:id=>n[id],querySelectorAll:s=>selectors[s]||[],createElement:()=>node(),body},
    URL:{createObjectURL(blob){blobs.push(blob);return 'blob:test'},revokeObjectURL(){}}, Blob,
    window:{confirm:()=>true},setTimeout(fn){fn()},...overrides};
  return {n,blobs,context};
}
function hostess(){
  const m={exports:{}};
  vm.runInNewContext(read('la-pestana/amfitriona.js'),{module:m});
  assert.equal(m.exports.parseIntent('Vull escriure un article').id,'write');
  assert.equal(m.exports.parseIntent('QUÈ ÉS LA PESTAÑA?').id,'about');
  assert.equal(m.exports.parseIntent('desactiva les notificacions del correu').id,'mail-off');
  assert.equal(m.exports.parseIntent('activa les notificacions del correu').id,'mail-on');
  assert.equal(m.exports.parseIntent('no desactiva les notificacions del correu'),null);
  assert.equal(m.exports.parseIntent('activa i desactiva les notificacions del correu'),null);
  const {n,context}=fixture(['lp-host-app','lp-host-form','lp-host-input','lp-host-response','lp-host-link','lp-host-mail','lp-host-state','lp-host-undo','lp-host-history','lp-host-trick','lp-host-explanation','lp-host-proof']);
  vm.runInNewContext(read('la-pestana/amfitriona.js'),context);
  const send=message=>{n['lp-host-input'].value=message;n['lp-host-form'].emit('submit')};
  assert.equal(n['lp-host-mail'].checked,true);
  send('desactiva les notificacions del correu');
  assert.equal(n['lp-host-mail'].checked,false);
  assert.match(n['lp-host-history'].children[0].textContent,/anterior: actives · posterior: desactivades · LOCAL_DEMO_ONLY/);
  n['lp-host-trick'].emit('click');assert.equal(n['lp-host-explanation'].hidden,false);assert.match(n['lp-host-proof'].textContent,/mail-off/);assert.match(n['lp-host-proof'].textContent,/LOCAL_DEMO_ONLY/);
  n['lp-host-undo'].emit('click');assert.equal(n['lp-host-mail'].checked,true);assert.match(n['lp-host-history'].children[0].textContent,/Revertit localment/);
  send('ensenya’m el truc');assert.match(n['lp-host-proof'].textContent,/Revertit localment/);
  send('vull publicar');assert.equal(n['lp-host-link'].attrs.href,'./autor/#contribuir');assert.match(n['lp-host-response'].textContent,/No publicaré res/);
  send('no desactiva les notificacions del correu');assert.equal(n['lp-host-mail'].checked,true);assert.equal(n['lp-host-link'].hidden,true);assert.match(n['lp-host-response'].textContent,/No he fet cap canvi/);
  n['lp-host-mail'].checked=false;n['lp-host-mail'].emit('change');assert.equal(n['lp-host-mail'].checked,false);
  send('desfés');assert.equal(n['lp-host-mail'].checked,true);
}
function catalogue(){
  const cards=['ensayo','manual','archivo'].map((category,i)=>node({dataset:{category,index:['pestanya atenció','botó inútil','marge arxiu'][i]}}));
  const buttons=['all','ensayo','manual','archivo'].map(category=>node({dataset:{category}}));
  const {n,context}=fixture(['archive-controls','catalogo-busqueda','catalogo-resultado','catalogo-vacio','catalogo-restablecer','catalogo-vacio-restablecer'],
    {'#catalogo-lista .book-card':cards,'#archive-controls .filter':buttons});
  vm.runInNewContext(read('la-pestana/editorial.js'),context);
  assert.equal(n['catalogo-resultado'].textContent,'3 de 3 lectures');
  buttons[2].emit('click');assert.deepEqual(cards.map(c=>c.hidden),[true,false,true]);
  assert.equal(buttons[2].attrs['aria-pressed'],'true');
  n['catalogo-busqueda'].value='BOTO INUTIL';n['catalogo-busqueda'].emit('input');assert.equal(cards[1].hidden,false);
  n['catalogo-busqueda'].value='no existe';n['catalogo-busqueda'].emit('input');assert.equal(n['catalogo-vacio'].hidden,false);
  n['catalogo-vacio-restablecer'].emit('click');assert.deepEqual(cards.map(c=>c.hidden),[false,false,false]);assert.equal(n['catalogo-busqueda'].focused,true);
}
async function newsroom(){
  const {n,context,blobs}=fixture(['desk-app','desk-form','desk-list','desk-filter','desk-count','desk-status','desk-history-list','desk-form-title','desk-new','desk-export','desk-clear','desk-import','story-title','story-pitch','story-draft','story-claim','story-source','story-evidence','story-stage','story-correction']);
  n['desk-filter'].value='all';
  vm.runInNewContext(read('la-pestana/redaccion/redaccion.js'),context);
  assert.equal(n['desk-count'].textContent,'2 visibles de 2 expedients locals');
  n['story-title'].value='Una prueba';n['story-pitch'].value='Una pregunta';n['story-stage'].value='ready';n['desk-form'].emit('submit');
  assert.match(n['desk-status'].textContent,/completa el text/);
  for(const id of ['story-draft','story-claim','story-source','story-evidence','story-correction'])n[id].value='Texto de prueba';
  n['desk-form'].emit('submit');assert.equal(n['desk-count'].textContent,'3 visibles de 3 expedients locals');
  assert.match(n['desk-status'].textContent,/no publicat/);
  n['desk-filter'].value='ready';n['desk-filter'].emit('change');assert.equal(n['desk-count'].textContent,'1 visibles de 3 expedients locals');
  n['desk-export'].emit('click');const exported=JSON.parse(await blobs.at(-1).text());assert.equal(exported.published,false);assert.equal(exported.records.length,3);assert.equal(exported.records.at(-1).history.length,1);
  n['desk-new'].emit('click');n['story-title'].value='Sin guardar';n['desk-form'].emit('input');n['desk-export'].emit('click');assert.match(n['desk-status'].textContent,/Desa l’edició/);
  n['desk-import'].files=[{size:100,text:async()=>JSON.stringify({format:'bad'})}];await n['desk-import'].emit('change');assert.match(n['desk-status'].textContent,/No s’ha importat/);
  n['desk-import'].files=[{size:5000,text:async()=>JSON.stringify(exported)}];await n['desk-import'].emit('change');assert.match(n['desk-status'].textContent,/recuperat/);assert.equal(n['desk-count'].textContent,'3 visibles de 3 expedients locals');
  n['story-title'].value='Siguiente';n['story-pitch'].value='Siguiente pregunta';n['story-stage'].value='draft';n['desk-form'].emit('submit');n['desk-export'].emit('click');
  const next=JSON.parse(await blobs.at(-1).text());assert.equal(next.records.at(-1).id,'LP-LOCAL-002');
}
async function author(){
  const {n,context,blobs}=fixture(['author-app','author-form','author-html','author-css','author-js','author-preview','author-status','author-stop','author-export','author-reset','author-import']);
  vm.runInNewContext(read('la-pestana/autor/autor.js'),context);
  assert.match(n['author-preview'].srcdoc,/default-src 'none'/);assert.match(n['author-preview'].srcdoc,/connect-src 'none'/);
  n['author-html'].value='<h1>Mi prueba</h1>';n['author-css'].value='h1{color:teal}';n['author-js'].value='console.log("demo")';n['author-form'].emit('submit');
  assert.match(n['author-preview'].srcdoc,/<h1>Mi prueba<\/h1>/);assert.match(n['author-preview'].srcdoc,/console\.log\("demo"\)/);
  n['author-stop'].emit('click');assert.match(n['author-preview'].srcdoc,/aturada/);
  n['author-export'].emit('click');const exported=JSON.parse(await blobs.at(-1).text());assert.equal(exported.published,false);assert.equal(exported.html,'<h1>Mi prueba</h1>');
  n['author-reset'].emit('click');assert.match(n['author-preview'].srcdoc,/Inés Margen/);
  n['author-import'].files=[{size:300,text:async()=>JSON.stringify(exported)}];await n['author-import'].emit('change');assert.match(n['author-status'].textContent,/Codi importat/);assert.equal(n['author-html'].value,exported.html);assert.doesNotMatch(n['author-preview'].srcdoc,/<h1>Mi prueba<\/h1>/);
  n['author-form'].emit('submit');assert.match(n['author-preview'].srcdoc,/<h1>Mi prueba<\/h1>/);
}
(async()=>{staticContract();console.log('PASS contrato estático y aislamiento declarado');hostess();console.log('PASS amfitriona: patrons, intencions, autorització local i reversió');catalogue();console.log('PASS catálogo: filtros, búsqueda y vacío');await newsroom();console.log('PASS mesa local: validación, guardado, filtro, exportación e importación');await author();console.log('PASS taller: previsualización, parada, exportación e importación');})().catch(err=>{console.error(err);process.exitCode=1;});
