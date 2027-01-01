'use strict';
const { test, expect } = require('@playwright/test');
const base = process.env.LA_PESTANA_TEST_URL || 'http://localhost:4000/la-pestana/';

test('La Pestaña catalogue routes and filters without publication', async ({page})=>{
  await page.goto(base);
  await expect(page.getByRole('heading',{name:'El que deixem obert.'})).toBeVisible();
  await expect(page.locator('.book-card:visible')).toHaveCount(3);
  await page.getByRole('button',{name:'Assaig',exact:true}).click();
  await expect(page.locator('.book-card:visible')).toHaveCount(1);
  await page.getByLabel('Cerca per títol o tema').fill('inexistente');
  await expect(page.locator('#catalogo-vacio')).toBeVisible();
  await page.getByRole('button',{name:'Torna a veure les tres.'}).click();
  await expect(page.locator('.book-card:visible')).toHaveCount(3);
  await page.getByRole('link',{name:'Llegeix LP/001'}).click();
  await expect(page).toHaveURL(/#lp-001$/);
  await expect(page.getByRole('heading',{name:'Tractat breu de les pestanyes obertes'}).last()).toBeVisible();
});
test('Catalan deterministic hostess routes intentions, changes only demo toggle and reverts',async({page})=>{
  await page.goto(base);
  const query=page.getByLabel('Què vols fer?');
  const submit=page.getByRole('button',{name:'Envia la intenció'});
  const toggle=page.locator('#lp-host-mail');
  await expect(toggle).toBeChecked();
  await query.fill('desactiva les notificacions del correu');await submit.click();
  await expect(toggle).not.toBeChecked();
  await expect(page.locator('#lp-host-history')).toContainText('anterior: actives · posterior: desactivades · LOCAL_DEMO_ONLY');
  await page.getByRole('button',{name:'Ensenya’m el truc'}).click();await expect(page.locator('#lp-host-proof')).toContainText('mail-off');await expect(page.locator('#lp-host-proof')).toContainText('LOCAL_DEMO_ONLY');
  await page.getByRole('button',{name:'Desfés el darrer canvi local'}).click();await expect(toggle).toBeChecked();
  await query.fill('vull publicar');await submit.click();await expect(page.locator('#lp-host-link')).toHaveAttribute('href','./autor/#contribuir');await expect(page.locator('#lp-host-response')).toContainText('No publicaré res');
  await query.fill('no desactiva les notificacions del correu');await submit.click();await expect(toggle).toBeChecked();await expect(page.locator('#lp-host-response')).toContainText('No he fet cap canvi');
});
test('Newsroom edits local work, not a publication', async({page})=>{
  const writes=[];page.on('request',req=>{if(req.method()!=='GET')writes.push(req.url())});
  await page.goto(new URL('redaccion/',base).href);
  await expect(page.locator('#desk-count')).toHaveText('2 visibles de 2 expedients locals');
  await page.getByLabel('Títol provisional').fill('Prueba editorial');
  await page.getByLabel('Pregunta i enfocament').fill('Prueba de trabajo aislada');
  await page.getByRole('button',{name:'Desa en aquesta pestanya'}).click();
  await expect(page.locator('#desk-count')).toHaveText('3 visibles de 3 expedients locals');
  await expect(page.locator('#desk-status')).toContainText('no publicat');
  await page.reload();await expect(page.locator('#desk-count')).toHaveText('2 visibles de 2 expedients locals');
  expect(writes).toEqual([]);
});
test('Personal author page edits HTML CSS JS only in an opaque sandbox',async({page})=>{
  await page.goto(new URL('autor/',base).href);
  const frame=page.locator('#author-preview');
  await expect(frame).toHaveAttribute('sandbox','allow-scripts');
  const preview=page.frameLocator('#author-preview');
  await expect(preview.getByRole('heading',{name:'Inés Margen'})).toBeVisible();
  await preview.getByRole('button',{name:'Obre la nota'}).click();
  await expect(preview.locator('#resultado')).toContainText('des del principi');
  await page.getByLabel('HTML',{exact:true}).fill('<h1>Mi página segura</h1><p id="out"></p>');
  await page.getByLabel('CSS',{exact:true}).fill('h1{color:rgb(24,54,46)}');
  await page.getByLabel('JavaScript',{exact:true}).fill('try { parent.document.title; document.getElementById("out").textContent="BAD"; } catch(e) { document.getElementById("out").textContent = "aislado"; }');
  await page.getByRole('button',{name:'Actualitza la previsualització'}).click();
  await expect(preview.getByRole('heading',{name:'Mi página segura'})).toBeVisible();
  await expect(preview.locator('#out')).toHaveText('aislado');
  await page.getByRole('button',{name:'Atura la previsualització'}).click();
  await expect(preview.getByText('Previsualització aturada.')).toBeVisible();
});
for(const width of [360,768,1440])test('no horizontal overflow at '+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  for(const route of ['', 'redaccion/','autor/']){
    await page.goto(new URL(route,base).href);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
    await expect(page.locator('h1')).toBeVisible();
  }
});
