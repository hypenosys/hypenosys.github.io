'use strict';
const { test, expect } = require('@playwright/test');
const base = process.env.LA_PESTANA_TEST_URL || 'http://localhost:4000/la-pestana/';

test('La Pestaña catalogue routes and filters without publication', async ({page})=>{
  await page.goto(base);
  await expect(page.getByRole('heading',{name:'Lo que dejamos abierto.'})).toBeVisible();
  await expect(page.locator('.book-card:visible')).toHaveCount(3);
  await page.getByRole('button',{name:'Ensayo',exact:true}).click();
  await expect(page.locator('.book-card:visible')).toHaveCount(1);
  await page.getByLabel('Buscar por título o tema').fill('inexistente');
  await expect(page.locator('#catalogo-vacio')).toBeVisible();
  await page.getByRole('button',{name:'Volver a ver las tres.'}).click();
  await expect(page.locator('.book-card:visible')).toHaveCount(3);
  await page.getByRole('link',{name:'Leer LP/001'}).click();
  await expect(page).toHaveURL(/#lp-001$/);
  await expect(page.getByRole('heading',{name:'Tratado breve de las pestañas abiertas'}).last()).toBeVisible();
});
test('Newsroom edits local work, not a publication', async({page})=>{
  const writes=[];page.on('request',req=>{if(req.method()!=='GET')writes.push(req.url())});
  await page.goto(new URL('redaccion/',base).href);
  await expect(page.locator('#desk-count')).toHaveText('2 visibles de 2 expedientes locales');
  await page.getByLabel('Título provisional').fill('Prueba editorial');
  await page.getByLabel('Pregunta y enfoque').fill('Prueba de trabajo aislada');
  await page.getByRole('button',{name:'Guardar en esta pestaña'}).click();
  await expect(page.locator('#desk-count')).toHaveText('3 visibles de 3 expedientes locales');
  await expect(page.locator('#desk-status')).toContainText('no publicado');
  await page.reload();await expect(page.locator('#desk-count')).toHaveText('2 visibles de 2 expedientes locales');
  expect(writes).toEqual([]);
});
test('Personal author page edits HTML CSS JS only in an opaque sandbox',async({page})=>{
  await page.goto(new URL('autor/',base).href);
  const frame=page.locator('#author-preview');
  await expect(frame).toHaveAttribute('sandbox','allow-scripts');
  const preview=page.frameLocator('#author-preview');
  await expect(preview.getByRole('heading',{name:'Inés Margen'})).toBeVisible();
  await preview.getByRole('button',{name:'Abrir nota'}).click();
  await expect(preview.locator('#resultado')).toContainText('desde el principio');
  await page.getByLabel('HTML',{exact:true}).fill('<h1>Mi página segura</h1><p id="out"></p>');
  await page.getByLabel('CSS',{exact:true}).fill('h1{color:rgb(24,54,46)}');
  await page.getByLabel('JavaScript',{exact:true}).fill('try { parent.document.title; document.getElementById("out").textContent="BAD"; } catch(e) { document.getElementById("out").textContent = "aislado"; }');
  await page.getByRole('button',{name:'Actualizar vista previa'}).click();
  await expect(preview.getByRole('heading',{name:'Mi página segura'})).toBeVisible();
  await expect(preview.locator('#out')).toHaveText('aislado');
  await page.getByRole('button',{name:'Detener vista previa'}).click();
  await expect(preview.getByText('Vista previa detenida.')).toBeVisible();
});
for(const width of [360,768,1440])test('no horizontal overflow at '+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  for(const route of ['', 'redaccion/','autor/']){
    await page.goto(new URL(route,base).href);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
    await expect(page.locator('h1')).toBeVisible();
  }
});
