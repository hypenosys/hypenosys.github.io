const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.KANBAN_TEST_URL || 'http://127.0.0.1:4000/dashboard.html';
const evidence = path.join(process.cwd(),'test-results','kanban-mobile');
const viewports = [360,390,768,1440];
const fixture = [
  {id:101,organizationId:'hypenosys',repository:'Axlfc/connect-core',estado:'Pending',asignados:['axlfc'],tags:['qa'],seccion:'Dashboard'},
  {id:102,organizationId:'hypenosys',repository:'Axlfc/tc',estado:'Working',asignados:['dot:paco'],tags:['qa'],seccion:'Dashboard'},
  {id:103,organizationId:'hypenosys',repository:'hypenosys/site',estado:'Pending',asignados:['dot:boinabot'],tags:Array.from({length:120},(_,i)=>'tag-'+String(i).padStart(3,'0')),seccion:'Dashboard'}
];

for(const width of viewports) {
  test('HYP-132 kanban filters, workspace menu and keyboard at '+width+'px', async ({browser})=>{
    const context=await browser.newContext({viewport:{width,height:800},hasTouch:width<1024,isMobile:width<768});
    try {
      const page=await context.newPage();
      // No live GitHub session or writes. Render actual UI using fixture data.
      await page.route('https://api.github.com/**',r=>r.abort());
      await page.goto(base,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>typeof renderKanbanFilters==='function' && typeof getFilteredTasks==='function' && typeof window.githubApi?.getActiveWorkspace==='function' && !!document.querySelector('#header-status-slot'));
      await page.evaluate(async rows=>{
        for (const id of ['login-overlay','unauthorized-overlay']) document.getElementById(id)?.style.setProperty('display','none','important');
        window.githubApi.getActiveWorkspace=()=> 'hypenosys';
        window.getUserOrganizations=orgs=>orgs;
        __workspaces__=Array.from({length:8},(_,i)=>({id:i?'fixture-'+i:'hypenosys',name:i?'Organización de prueba '+i:'Hypenosys'}));
        currentTasks=rows;
        window.__initialFixture=JSON.stringify(rows);
        // Keep real filter computation; only replace unrelated charts / provider calls.
        window.renderDashboard=()=>{
          renderKanbanFilters();
          document.getElementById('kanban-board').dataset.visibleIds=getFilteredTasks(currentTasks).map(t=>t.id).join(',');
        };
        await renderWorkspaceSelector();
        renderDashboard();
      },fixture);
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
    } finally {await context.close();}
  });
}
