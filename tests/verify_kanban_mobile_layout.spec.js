const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const evidence = path.join(process.cwd(),'test-results','kanban-mobile');
const viewports = [360,390,768,1440];
const fixture = [
  {id:101,organizationId:'hypenosys',repository:'Axlfc/connect-core',estado:'Pending',asignados:['axlfc'],tags:['qa'],seccion:'Dashboard'},
  {id:102,organizationId:'hypenosys',repository:'Axlfc/tc',estado:'Working',asignados:['dot:paco'],tags:['qa'],seccion:'Dashboard'},
  {id:103,organizationId:'hypenosys',repository:'hypenosys/site',estado:'Pending',asignados:['dot:boinabot'],tags:Array.from({length:250},(_,i)=>'tag-'+String(i).padStart(3,'0')),seccion:'Dashboard'}
];


// Deterministic UI fixture: actual dashboard toolbar markup, inline Dashboard CSS,
// actual header and filter code, no auth/network. Supply only the Tailwind
// utility subset used by this fragment (the deployed site loads these via CDN).
const { execFileSync }=require('node:child_process');
const root=process.cwd();
// Immutable historical pre-fix source, never the moving PR parent.
const BASELINE_REVISION='873c4adcbc256cd43790549160c99ae1a9f97d3d';
const utility=`
*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:#020617;color:#f1f5f9;font-family:Arial,sans-serif}
main{padding:24px;width:100%;min-width:0}button,input,select{font:inherit}button{cursor:pointer;background:#1e293b;color:#f1f5f9}
.hidden{display:none!important}.flex{display:flex}.flex-col{flex-direction:column}.flex-wrap{flex-wrap:wrap}.flex-grow,.flex-1{flex:1}
.items-start{align-items:flex-start}.items-center{align-items:center}.justify-between{justify-content:space-between}
.gap-2{gap:.5rem}.gap-3{gap:.75rem}.gap-4{gap:1rem}.mb-4{margin-bottom:1rem}.mb-6{margin-bottom:1.5rem}
.p-4{padding:1rem}.p-3{padding:.75rem}.p-1\.5{padding:.375rem}.px-3{padding-left:.75rem;padding-right:.75rem}
.px-4{padding-left:1rem;padding-right:1rem}.py-1{padding-top:.25rem;padding-bottom:.25rem}.py-2{padding-top:.5rem;padding-bottom:.5rem}
.space-y-4>*+*{margin-top:1rem}.text-xs{font-size:.75rem}.text-sm{font-size:.875rem}
.relative{position:relative}.absolute{position:absolute}.right-0{right:0}.inline-block{display:inline-block}.w-56{width:14rem}.w-full{width:100%}
.overflow-hidden{overflow:hidden}.overflow-y-auto{overflow-y:auto}.max-h-0{max-height:0}.opacity-0{opacity:0}
.rounded-lg,.rounded-xl,.rounded-full{border-radius:.5rem}.border{border:1px solid #334155}
@media(min-width:640px){.sm\\:flex-row{flex-direction:row}.sm\\:items-center{align-items:center}}
`;
function readSource(file,revision){
  return revision?execFileSync('git',['show',revision+':'+file],{encoding:'utf8'}):fs.readFileSync(path.join(root,file),'utf8');
}
async function loadFixture(page,revision=null){
  const html=readSource('dashboard.html',revision);
  const css=html.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/@import[^;]+;/g,'');
  const start=html.indexOf('<!-- Kanban Board -->');
  const end=html.indexOf('<!-- Columns -->',start);
  const markup=html.slice(start,end)+'</div></section>';
  await page.route('**/*',route=>route.abort());
  await page.setContent('<!doctype html><html lang="es"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+utility+css+'</style></head><body class="dashboard-page"><main id="contenido">'+markup+'</main></body></html>');
  await page.evaluate(()=>{window.HypenosysConsent={};});
  for(const file of ['assets/javascript/global-header.js','assets/javascript/dashboard-config.js','assets/javascript/dashboard-ui.js']){
    await page.addScriptTag({content:readSource(file,revision)});
  }
  await page.evaluate(async rows=>{
    window.githubApi={getActiveWorkspace:()=> 'hypenosys'};
    window.getUserOrganizations=orgs=>orgs;
    __workspaces__=Array.from({length:8},(_,i)=>({id:i?'fixture-'+i:'hypenosys',name:i?'Organización de prueba '+i:'Hypenosys'}));
    currentTasks=rows;
    window.__initialFixture=JSON.stringify(rows);
    window.renderDashboard=()=>{
      renderKanbanFilters();
      document.getElementById('kanban-board').dataset.visibleIds=getFilteredTasks(currentTasks).map(t=>t.id).join(',');
    };
    await renderWorkspaceSelector();
    renderDashboard();
  },fixture);
}
for(const width of viewports) {
  test('HYP-132 kanban filters, workspace menu and keyboard at '+width+'px', async ({browser})=>{
    test.setTimeout(30000);
    const context=await browser.newContext({viewport:{width,height:800},hasTouch:width<1024,isMobile:width<768});
    try {
      const page=await context.newPage();
      await loadFixture(page);
      const toolbar=page.locator('#kanban-toolbar');
      await toolbar.scrollIntoViewIfNeeded();
      const toggle=page.locator('#kanban-filters-toggle');
      await expect(toggle).toHaveAttribute('aria-expanded','false');
      await expect(page.locator('#kanban-filter-container')).toBeHidden();
      await expect(page.locator('#kanban-new-task')).toBeVisible();
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded','true');
      await expect(page.locator('#kanban-filter-container')).toBeVisible();
      const order=await page.evaluate(()=>({
        toolbar:document.querySelector('#kanban-toolbar').getBoundingClientRect().bottom,
        panel:document.querySelector('#kanban-filter-container').getBoundingClientRect().top,
        ids:document.querySelector('#kanban-board').dataset.visibleIds
      }));
      expect(order.toolbar).toBeLessThanOrEqual(order.panel+1);
      expect(order.ids).toBe('101,102,103');
      const repo=page.locator('[data-filter-group="repos"]');
      await expect(repo).toBeVisible();
      await repo.getByRole('button',{name:'Axlfc/connect-core',exact:true}).click();
      await expect(page.locator('#kanban-board')).toHaveAttribute('data-visible-ids','101');
      await expect(repo.getByRole('button',{name:'Axlfc/connect-core',exact:true})).toHaveAttribute('aria-pressed','true');
      if(width<1024){
        await expect(page.getByLabel('Tipo de filtro')).toBeVisible();
        await expect(page.locator('.kanban-filter-group:visible')).toHaveCount(1);
        await page.getByLabel('Tipo de filtro').selectOption('states');
      }
      await page.locator('[data-filter-group="states"]').getByRole('button',{name:'PENDING',exact:true}).click();
      await expect(page.locator('#kanban-board')).toHaveAttribute('data-visible-ids','101');
      if(width<1024) await page.getByLabel('Tipo de filtro').selectOption('members');
      await page.locator('[data-filter-group="members"]').getByRole('button',{name:'Axel',exact:true}).click();
      await expect(page.locator('#kanban-board')).toHaveAttribute('data-visible-ids','101');
      await page.getByRole('button',{name:'Limpiar todo',exact:true}).click();
      await expect(page.locator('#kanban-board')).toHaveAttribute('data-visible-ids','101,102,103');
      if(width<1024) await page.getByLabel('Tipo de filtro').selectOption('tags');
      const tags=page.locator('[data-filter-group="tags"]');
      await expect(tags.locator('.filter-pill')).toHaveCount(8);
      await tags.getByRole('button',{name:'Página siguiente de Tags'}).click();
      await expect(tags.locator('.filter-pill')).toHaveCount(8);
      await tags.getByLabel('Buscar tags').fill('tag-119');
      await expect(tags.locator('.filter-pill')).toHaveCount(1);
      await tags.getByRole('button',{name:'tag-119',exact:true}).click();
      await expect(page.locator('#kanban-board')).toHaveAttribute('data-visible-ids','103');
      // Selection rerenders the panel without changing any task records.
      expect(await page.evaluate(()=>JSON.stringify(currentTasks)===window.__initialFixture)).toBe(true);
      await page.getByLabel('Buscar tags').focus();
      await page.keyboard.press('Escape');
      await expect(toggle).toHaveAttribute('aria-expanded','false');
      await expect(toggle).toBeFocused();
      await expect(page.locator('#kanban-filter-container')).toBeHidden();
      fs.mkdirSync(evidence,{recursive:true});
      await toolbar.scrollIntoViewIfNeeded();
      await page.screenshot({path:path.join(evidence,'closed-'+width+'.png')});
      await toggle.click();
      await page.screenshot({path:path.join(evidence,'filters-'+width+'.png')});
      await toggle.click();
      if(width<1024) await page.locator('#gh-mobile-toggle').click();
      const workspace=page.locator('#workspace-menu-button');
      await workspace.scrollIntoViewIfNeeded();
      if(width<1024) await workspace.tap(); else await workspace.press('ArrowDown');
      await expect(workspace).toHaveAttribute('aria-expanded','true');
      const menu=page.locator('#workspace-menu');
      await expect(menu).toBeVisible();
      const bounds=await menu.boundingBox();
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x+bounds.width).toBeLessThanOrEqual(width+1);
      await page.screenshot({path:path.join(evidence,'workspace-'+width+'.png')});
      await menu.locator('button').first().focus();
      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden();
      await expect(workspace).toBeFocused();
      await expect(workspace).toHaveAttribute('aria-expanded','false');
      if(width<1024) await page.locator('#gh-mobile-toggle').click();
      const viewportOverflow=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
      expect(viewportOverflow).toBeLessThanOrEqual(1);
      console.log('PASS HYP-132',width,'px: finite search, filters, focus/escape, menu in viewport, task data immutable');
    } finally {await context.close().catch(()=>{});}
  });
}

for(const width of [360,390]){
  test('HYP-132 baseline repro: overflow and clipped workspace menu at '+width+'px',async({browser})=>{
    const context=await browser.newContext({viewport:{width,height:800},hasTouch:true,isMobile:true});
    try{
      const page=await context.newPage();
      // Fail explicitly if the historical Git object is unavailable.
      const revision=execFileSync('git',['rev-parse','--verify',BASELINE_REVISION+'^{commit}'],{encoding:'utf8'}).trim();
      expect(revision).toBe(BASELINE_REVISION);
      await loadFixture(page,revision);
      await page.locator('#kanban-filters-toggle').click();
      const clipped=await page.locator('#kanban-filter-container').evaluate(el=>({limit:el.style.maxHeight,scroll:el.scrollHeight,client:el.clientHeight}));
      expect(clipped.limit).toBe('1000px');
      expect(clipped.scroll).toBeGreaterThan(clipped.client);
      fs.mkdirSync(evidence,{recursive:true});
      await page.screenshot({path:path.join(evidence,'baseline-filters-'+width+'.png')});
      await page.locator('#gh-mobile-toggle').click();
      await page.locator('#workspace-menu-button').scrollIntoViewIfNeeded();
      await page.locator('#workspace-menu-button').tap();
      const bounds=await page.locator('#workspace-menu').boundingBox();
      expect(bounds.x).toBeLessThan(0);
      await page.screenshot({path:path.join(evidence,'baseline-workspace-'+width+'.png')});
      console.log('REPRO HYP-132 original',revision,width,'px:',JSON.stringify({clipped,bounds}));
    } finally {await context.close().catch(()=>{});}
  });
}
