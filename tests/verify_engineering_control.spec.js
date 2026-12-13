const {test,expect}=require('@playwright/test');
const origin='http://localhost:4000';
const auth=(workspace,valid)=>'window.githubApi={validateToken:async()=>({valid:'+valid+',user:{login:"pilot-tester",isTeamMember:true}}),getActiveWorkspace:()=>'+JSON.stringify(workspace)+',fetchOrgMetaWithDualRead:async()=>({content:{members:[{handle:"pilot-tester"}]}}),getAuthToken:()=>null};';
async function setup(page,workspace='hypenosys',valid=true){
  await page.route('**/assets/javascript/github-api.js',r=>r.fulfill({contentType:'application/javascript',body:auth(workspace,valid)}));
}
test('historical CI capture renders with explicit unavailable live status and no authorization',async({page})=>{
  await setup(page);await page.route('https://api.github.com/repos/hypenosys/hypenosys.github.io/**',r=>r.fulfill({status:403,body:'{}'}));
  await page.goto(origin+'/control/engineering/');
  await expect(page.getByRole('heading',{name:'Engineering Control',exact:true})).toBeVisible();
  await expect(page.getByText('54/54',{exact:true})).toBeVisible();
  await expect(page.getByText('42/54',{exact:true})).toBeVisible();
  await expect(page.getByText(/Estado actual no verificado/)).toBeVisible();
  await expect(page.getByText(/no se pudo contrastar con el HEAD actual/)).toBeVisible();
  await expect(page.getByText(/No autoriza merge ni cierre/)).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await expect(page.getByRole('heading',{name:'Benchmark comparativo · captura de CI'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
});
test('unauthorized and other workspace never load engineering data',async({page})=>{
  await setup(page,'hais');let calls=0;
  await page.route('**/assets/data/engineering/pilot-snapshot.json',r=>{calls++;return r.abort();});
  await page.goto(origin+'/control/engineering/');await expect(page.locator('#eco-loading')).toContainText('Selecciona el workspace Hypenosys');
  await expect(page.locator('#eco-content')).toBeHidden();expect(calls).toBe(0);
  await setup(page,'hypenosys',false);await page.reload();await expect(page.locator('#eco-loading')).toContainText('Acceso denegado');
  await expect(page.locator('#eco-content')).toBeHidden();expect(calls).toBe(0);
});
test('live PR uses current SHA and GET only; prior capture stays historical',async({page})=>{
  await setup(page);const repo={id:629427680,full_name:'hypenosys/hypenosys.github.io'},head='a'.repeat(40);
  const pr={number:504,head:{sha:head,repo},base:{sha:'b'.repeat(40),ref:'develop',repo},state:'open',draft:true,merged:false,updated_at:'2026-12-12T22:48:00Z'};
  const methods=[];
  await page.route('https://api.github.com/repos/hypenosys/hypenosys.github.io/**',r=>{
    methods.push(r.request().method());expect(r.request().headers().authorization).toBeUndefined();
    const url=r.request().url();return r.fulfill({contentType:'application/json',body:JSON.stringify(url.includes('/check-runs')?{total_count:1,check_runs:[{id:100,name:'benchmark',app:{slug:'github-actions'},head_sha:head,status:'completed',conclusion:'success'}]}:pr)});
  });
  await page.goto(origin+'/control/engineering/');await expect(page.getByText('1/12',{exact:true})).toBeVisible();
  await expect(page.getByText(/Captura histórica: corresponde a otro HEAD/)).toBeVisible();
  expect(methods.length).toBeGreaterThanOrEqual(3);expect(methods.every(x=>x==='GET')).toBe(true);
});

test('R5–R7 panels render actual archived data and lesson filters',async({page})=>{
  await setup(page);await page.route('https://api.github.com/repos/hypenosys/hypenosys.github.io/**',r=>r.fulfill({status:403,body:'{}'}));
  await page.goto(origin+'/control/engineering/');
  await expect(page.getByRole('heading',{name:'R5 · Collective Learning'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'R6 · Dynamic Agent Reviewers'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'R7 · Benchmark de contratos'})).toBeVisible();
  await expect(page.getByText('30/30',{exact:true})).toBeVisible();
  await expect(page.getByText('17/17',{exact:true})).toBeVisible();
  await page.getByRole('combobox',{name:'Filtrar lecciones por agente'}).selectOption('boinabot');
  await page.getByRole('combobox',{name:'Filtrar lecciones por superficie'}).selectOption('dependencies');
  await expect(page.getByText('1 lecciones coincidentes',{exact:true})).toBeVisible();
  await page.locator('summary').filter({hasText:'benchmark-lockfiles'}).click();
  await expect(page.getByText(/Contrastar cambios semánticos/)).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
});
test('extended archive failure is explicit and core snapshot remains available',async({page})=>{
  await setup(page);await page.route('https://api.github.com/repos/hypenosys/hypenosys.github.io/**',r=>r.fulfill({status:403,body:'{}'}));
  await page.route('**/assets/data/engineering/extended-snapshot.json',r=>r.fulfill({status:404,body:'{}'}));
  await page.goto(origin+'/control/engineering/');
  await expect(page.getByRole('heading',{name:'Captura R5–R7 no disponible'})).toBeVisible();
  await expect(page.getByText('54/54',{exact:true})).toBeVisible();
});

test('agent handoff exports read-only JSON with recipient-specific lessons and no fabricated delivery',async({page})=>{
  await setup(page);await page.route('https://api.github.com/repos/hypenosys/hypenosys.github.io/**',r=>r.fulfill({status:403,body:'{}'}));
  await page.goto(origin+'/control/engineering/');
  await expect(page.getByRole('heading',{name:'Traspaso de evidencias a agentes'})).toBeVisible();
  await page.getByRole('combobox',{name:'Destinatario del informe'}).selectOption('boinabot');
  const box=page.getByRole('textbox',{name:'Informe JSON de ingeniería'});
  const data=JSON.parse(await box.inputValue());expect(data.recipient).toBe('boinabot');expect(data.taskBinding.state).toBe('inventory-unverified');
  expect(data.delivery).toBe('manual-export-not-sent');expect(data.authority.executionAuthorized).toBe(false);
  expect(data.lessons.some(x=>x.id==='benchmark-lockfiles')).toBe(true);
  const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Descargar JSON'}).click()]);
  expect(download.suggestedFilename()).toBe('hypenosys-engineering-boinabot-pr-504.json');
});
