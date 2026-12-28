const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const evidence=path.join(process.cwd(),'test-results','kanban-team-bar');
const baseline=process.env.HYP132_BASELINE_SITE;
const fixed=path.join(process.cwd(),'_site');
// Tailwind is loaded from CDN in the actual page; reproduce only markup utilities
// used by this isolated shell. All custom layout and Bootstrap rules are read
// from the Jekyll-compiled assets/main.css, including the historical build.
const utilities=`
.h-full{height:100%}.flex{display:flex}.flex-col{flex-direction:column}.flex-grow{flex-grow:1}.flex-wrap{flex-wrap:wrap}
.hidden{display:none!important}.w-full{width:100%}.items-center{align-items:center}.justify-between{justify-content:space-between}.justify-center{justify-content:center}
.gap-2{gap:.5rem}.gap-4{gap:1rem}.px-6{padding-left:1.5rem;padding-right:1.5rem}.px-3{padding-left:.75rem;padding-right:.75rem}.py-2{padding-top:.5rem;padding-bottom:.5rem}
.p-6{padding:1.5rem}.mx-auto{margin-left:auto;margin-right:auto}.max-w-\\[1600px\\]{max-width:1600px}
.min-h-\\[44px\\]{min-height:44px}.max-h-\\[1000px\\]{max-height:1000px}.overflow-hidden{overflow:hidden}
.font-bold{font-weight:700}.whitespace-nowrap{white-space:nowrap}.text-xs{font-size:.75rem;line-height:1rem}
.relative{position:relative}.absolute{position:absolute}.right-0{right:0}.inline-block{display:inline-block}
.w-56{width:14rem}.text-slate-400{color:#94a3b8}.bg-emerald-500{background:#10b981}.bg-slate-900{background:#0f172a}.border-b{border-bottom:1px solid #1e293b}
@media(min-width:1024px){.lg\\:px-3\\.5{padding-left:.875rem;padding-right:.875rem}.lg\\:py-2{padding-top:.5rem;padding-bottom:.5rem}.lg\\:text-sm{font-size:.875rem;line-height:1.25rem}}
`;
function file(site,p){return fs.readFileSync(path.join(site,p),'utf8');}
function shell(site){
  const html=file(site,'dashboard.html');
  const css=file(site,'assets/main.css');
  if(!css.includes('.member-filters-bar')) throw Error('Compiled Dashboard Sass missing');
  const start=html.match(/<html[^>]*>/i)[0];
  const body=html.match(/<body[^>]*>/i)[0];
  const bar=html.slice(html.indexOf(body)+body.length,html.indexOf('<main',html.indexOf(body)));
  const main=html.match(/<main[^>]*>/i)[0];
  const styles=Array.from(html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi),m=>m[1]).join('\n').replace(/@import[^;]+;/g,'');
  return '<!doctype html>'+start+'<head><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+css+'\n'+utilities+'\n'+styles+'</style></head>'+body+bar+main+'<div style="height:2200px">Fixture scroll content</div></main></body></html>';
}
async function mount(page,site){
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin==='https://fixture.invalid' && url.pathname==='/dashboard.html')return route.fulfill({contentType:'text/html',body:shell(site)});
    if(url.origin==='https://fixture.invalid' && url.pathname==='/assets/images/brand/logo_simple.svg')return route.fulfill({contentType:'image/svg+xml',body:file(site,'assets/images/brand/logo_simple.svg')});
    return route.abort();
  });
  await page.goto('https://fixture.invalid/dashboard.html');
  await hydrate(page,site);
}
async function hydrate(page,site){
  await page.evaluate(()=>{window.HypenosysConsent={};});
  for(const name of ['global-header.js','dashboard-config.js','dashboard-ui.js','auth.js']){
    await page.addScriptTag({content:file(site,'assets/javascript/'+name)});
  }
  await page.evaluate(async()=>{
    window.githubApi={getActiveWorkspace:()=> 'hypenosys',getAuthToken:()=>null};
    window.getUserOrganizations=orgs=>orgs;
    __workspaces__=[{id:'hypenosys',name:'Hypenosys'},{id:'test',name:'Organización de prueba'}];
    currentTasks=[{id:101,organizationId:'hypenosys',asignados:['dot:paco'],estado:'Pending'}];
    window.__initialFixture=JSON.stringify(currentTasks);
    window.authManager=Object.create(AuthManager.prototype);
    document.dispatchEvent(new CustomEvent('authReady',{detail:{user:{login:'test-maintainer'}}}));
    window.renderDashboard=()=>{renderMemberToggles();initMemberFiltersToggle();};
    await renderWorkspaceSelector();
    renderDashboard();
  });
}
async function geometry(page){
  return page.evaluate(()=>{
    const header=document.querySelector('.gh-navbar'),bar=document.querySelector('#member-filters-bar'),filters=document.querySelector('#member-filters');
    const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
    const h=rect(header), b=rect(bar), f=rect(filters);
    const buttons=[...filters.querySelectorAll('button')].map(el=>{
      const r=rect(el);const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return {...r,label:el.textContent.trim(),hit:el.contains(hit)};
    });
    return {header:h,bar:b,filters:f,buttons,headerShrink:getComputedStyle(header).flexShrink,barShrink:getComputedStyle(bar).flexShrink,top:getComputedStyle(bar).top,bodyScroll:document.body.scrollTop,documentScroll:document.documentElement.scrollTop,windowScroll:window.scrollY,viewport:innerWidth};
  });
}
function good(g){
  return g.header.height>=64 && g.bar.height>=44 && g.bar.y>=g.header.bottom-1 &&
    g.buttons.length>0 && g.buttons.every(b=>b.height>=43 && b.y>=g.header.bottom-1 && b.y>=g.bar.y-1 && b.bottom<=g.bar.bottom+1 && b.x>=-1 && b.right<=g.viewport+1 && b.hit);
}
async function assertVisible(page){
  await expect.poll(async()=>good(await geometry(page)),{timeout:5000}).toBe(true);
  return geometry(page);
}
async function scrollPage(page){
  await page.evaluate(()=>{document.body.scrollTop=936;document.documentElement.scrollTop=936;window.scrollTo(0,936);});
  await expect.poll(async()=>{const g=await geometry(page);return Math.max(g.bodyScroll,g.documentScroll,g.windowScroll);}).toBeGreaterThan(0);
}
async function clickMember(page,name){
  for(let i=0;i<20;i++){
    const button=page.locator('#member-filters').getByRole('button',{name:new RegExp(name,'i')});
    if(await button.count()){
      await assertVisible(page);
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed','true');
      return;
    }
    const next=page.locator('#member-filters').getByRole('button',{name:'Página siguiente de colaboradores'});
    if(!await next.count())break;
    await assertVisible(page);
    await next.click();
  }
  throw Error('Member not reachable: '+name);
}
for(const width of [360,390,750,751,768,922,1023,1363,1440]){
  test('HYP-132 compiled team bar '+width+'px',async({browser})=>{
    const compact=width<1024,context=await browser.newContext({viewport:{width,height:width>=1024?936:800},hasTouch:compact,isMobile:width<768});
    try{
      const page=await context.newPage();
      await mount(page,fixed);
      const team=page.locator(compact?'#member-filters-toggle-mobile':'#member-filters-toggle'),bar=page.locator('#member-filters-bar');
      await expect(team).toHaveAttribute('aria-expanded','true');
      const start=await assertVisible(page);
      fs.mkdirSync(evidence,{recursive:true});
      await page.screenshot({path:path.join(evidence,'team-start-'+width+'.png')});
      await scrollPage(page);
      const scrolled=await assertVisible(page);
      await page.screenshot({path:path.join(evidence,'team-scroll-'+width+'.png')});
      await team.click();
      await expect(team).toHaveAttribute('aria-expanded','false');
      await expect(bar).toHaveAttribute('aria-hidden','true');
      await expect.poll(async()=>(await geometry(page)).bar.height).toBeLessThan(2);
      await page.reload();await hydrate(page,fixed);
      await expect(team).toHaveAttribute('aria-expanded','false');
      await team.click();
      await expect(team).toHaveAttribute('aria-expanded','true');
      await assertVisible(page);
      if(compact){
        const nav=page.locator('#gh-mobile-toggle'),account=page.locator('#gh-mobile-account-toggle');
        await nav.click();
        await expect(nav).toHaveAttribute('aria-expanded','true');
        await expect(team).toHaveAttribute('aria-expanded','false');
        await expect(bar).toHaveAttribute('aria-hidden','true');
        expect(await page.evaluate(()=>localStorage.getItem('member_filters_collapsed'))).toBe('false');
        await team.click();
        await expect(nav).toHaveAttribute('aria-expanded','false');
        await expect(team).toHaveAttribute('aria-expanded','true');
        await expect(team).toBeFocused();
        await assertVisible(page);
        await nav.click();await account.click();
        await expect(nav).toHaveAttribute('aria-expanded','false');
        await expect(account).toHaveAttribute('aria-expanded','true');
        await expect(team).toHaveAttribute('aria-expanded','false');
        await team.click();
        await expect(account).toHaveAttribute('aria-expanded','false');
        await assertVisible(page);
        await nav.click();await page.keyboard.press('Escape');
        await expect(nav).toBeFocused();
        await expect(team).toHaveAttribute('aria-expanded','true');
        await assertVisible(page);
      }
      await clickMember(page,'BoinaBot');
      await clickMember(page,'Paco');
      const todos=page.locator('#member-filters').getByRole('button',{name:/Todos/});
      await todos.click();await expect(todos).toHaveAttribute('aria-pressed','true');
      const prev=page.locator('#member-filters').getByRole('button',{name:'Página anterior de colaboradores'});
      while(await prev.count()){await assertVisible(page);await prev.click();}
      await assertVisible(page);
      expect(await page.evaluate(()=>JSON.stringify(currentTasks)===window.__initialFixture)).toBe(true);
      if(width===390){
        await page.locator('#gh-mobile-toggle').click();
        await page.setViewportSize({width:1440,height:936});
        await expect(page.locator('#member-filters-toggle')).toHaveAttribute('aria-expanded','true');
        await assertVisible(page);
      }
      console.log('PASS HYP-132 compiled team',width,JSON.stringify({start:{header:start.header,bar:start.bar},scrolled:{header:scrolled.header,bar:scrolled.bar,bodyScroll:scrolled.bodyScroll,documentScroll:scrolled.documentScroll},hitTest:true}));
    }finally{await context.close();}
  });
}
test('HYP-132 compiled historical desktop clipping',async({browser})=>{
  if(!baseline)throw Error('Historical compiled site unavailable');
  const context=await browser.newContext({viewport:{width:1363,height:936}});
  try{
    const page=await context.newPage();await mount(page,baseline);await scrollPage(page);
    const g=await geometry(page);
    console.log('REPRO HYP-132 compiled baseline 1a193090 desktop',JSON.stringify(g));
    expect(good(g)).toBe(false);
    expect(g.top).toBe('64px');
    fs.mkdirSync(evidence,{recursive:true});
    await page.screenshot({path:path.join(evidence,'team-baseline-desktop.png')});
  }finally{await context.close();}
});
test('HYP-132 compiled historical hamburger covers expanded team',async({browser})=>{
  if(!baseline)throw Error('Historical compiled site unavailable');
  const context=await browser.newContext({viewport:{width:390,height:800},hasTouch:true,isMobile:true});
  try{
    const page=await context.newPage();await mount(page,baseline);
    const nav=page.locator('#gh-mobile-toggle'),team=page.locator('#member-filters-toggle-mobile');
    await nav.click();await team.click();await team.click();
    await expect(nav).toHaveAttribute('aria-expanded','true');
    await expect(team).toHaveAttribute('aria-expanded','true');
    const g=await geometry(page);
    console.log('REPRO HYP-132 compiled baseline 1a193090 compact',JSON.stringify(g));
    expect(good(g)).toBe(false);
    fs.mkdirSync(evidence,{recursive:true});
    await page.screenshot({path:path.join(evidence,'team-baseline-hamburger.png')});
  }finally{await context.close();}
});
