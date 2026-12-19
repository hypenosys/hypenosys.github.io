import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const src = await readFile(new URL('../functions/api/forgejo/repos.js',import.meta.url),'utf8');
const {onRequestGet} = await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const repo = {owner:{login:'Hypenosys'},private:false,mirror:true,name:'the_machine',default_branch:'master',secret:'never_return'};
const req = {request:new Request('https://dev.hypenosys.com/api/forgejo/repos?org=evil',{headers:{authorization:'Bearer test',cookie:'ignored'}})};
let calls=0;
global.fetch=async (url,options)=>{
  assert.equal(url,'https://git.hypenosys.com/api/v1/orgs/Hypenosys/repos?limit=50&page='+(++calls));
  assert.deepEqual(options.headers,{Accept:'application/json','User-Agent':'Hypenosys-Public-Catalog/1.0'});
  assert.ok(!('credentials' in options));
  assert.equal(options.redirect,'manual');
  return calls===1 ? Response.json([repo,{...repo,private:true,name:'hidden'},{...repo,name:'../bad'},{...repo,owner:{login:'other'},name:'other'},{...repo,private:undefined,name:'unknown'}],{headers:{Link:'<https://untrusted.invalid>; rel="next"'}})
    : Response.json([repo,{...repo,name:'public-two'}]);
};
const result=await onRequestGet(req);
assert.equal(result.status,200);
const data=await result.json();
assert.deepEqual(data.repos.map(r=>r.name),['the_machine','public-two']);
assert.equal(data.repos[0].branch,'master');
assert.ok(!JSON.stringify(data).includes('never_return'));
global.fetch=async()=>new Response('private error',{status:403});
assert.equal((await onRequestGet(req)).status,502);
for (const [response,stage,status] of [
  [new Response(null,{status:302,headers:{Location:'https://example.com'}}),'http',302],
  [new Response('private upstream text'),'content_type',200],
  [new Response('bad',{headers:{'Content-Type':'application/json;charset=utf-8'}}),'json',200],
  [Response.json({}),'schema',200],
  [null,'request',null]
]) {
  global.fetch=async()=>{if(!response) throw Error('private upstream text'); return response;};
  const err=await onRequestGet(req);
  assert.equal(err.status,502);
  assert.deepEqual(await err.json(),{error:'catalog_unavailable',stage,status});
}
global.fetch=async()=>Response.json([]);
assert.deepEqual((await (await onRequestGet(req)).json()).repos,[]);
console.log('Forgejo public catalog tests passed');

// Minimal DOM for rendering, filtering and recovery without browser dependencies.
const {runInNewContext}=await import('node:vm');
function element(tag) {
  return {tag,value:'',children:[],append(x){this.children.push(x)},replaceChildren(){this.children=[]}};
}
const ids=Object.fromEntries(['repos','reload','type','status','query','form'].map(id=>[id,element(id)]));
ids.type.value='all';
const document={getElementById:id=>ids[id],querySelector:id=>ids[id],createElement:element};
const ui=await readFile(new URL('../assets/javascript/forgejo-catalog.js',import.meta.url),'utf8');
let request;
const fetchCatalog=async (url,options)=>{
  request=[url,options.credentials];
  return Response.json(data);
};
const ctx={document,fetch:fetchCatalog,AbortController,setTimeout,clearTimeout};
runInNewContext(ui,ctx);
await new Promise(r=>setImmediate(r));
assert.deepEqual(request,['/api/forgejo/repos','omit']);
assert.equal(ids.repos.children.length,2);
ids.query.value='THE_';
ids.query.oninput();
assert.equal(ids.repos.children.length,1);
assert.equal(ids.repos.children[0].children[0].children[0].href,'https://git.hypenosys.com/Hypenosys/the_machine');
ids.query.value='';
ids.type.value='archived';
ids.type.onchange();
assert.equal(ids.repos.children.length,0);
ids.type.value='all';
ctx.fetch=async()=>new Response('error',{status:502});
await ids.reload.onclick();
assert.match(ids.status.textContent,/Copia pública/);
assert.equal(ids.repos.children.length,14);
assert.equal(ids.type.disabled,false);
assert.equal(ids.repos.children.filter(card=>card.children[1].children[0].textContent.includes('main')).length,2);
ids.type.value='mirror';
ids.type.onchange();
assert.equal(ids.repos.children.length,14);
ids.type.value='all';
ctx.fetch=fetchCatalog;
await ids.reload.onclick();
assert.equal(ids.type.disabled,false);
assert.equal(ids.repos.children.length,2);
assert.equal(ids.reload.disabled,false);
console.log('Catalog UI simulation passed');
