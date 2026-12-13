const {test,expect}=require('@playwright/test');
const origin='http://localhost:4000';
const api='https://api.github.com/repos/hypenosys/hypenosys.github.io';
const sha='a'.repeat(40), other='b'.repeat(40);
const auth=String.raw`
window.__scope='hypenosys';
window.githubApi={
  getAuthToken:()=> 'fixture-token-never-forward',
  clearAuth:()=>{},
  validateToken:async()=>({valid:!window.__denied,user:{login:'verified-tester',isTeamMember:true,avatar_url:''}}),
  getActiveWorkspace:()=>window.__scope,
  fetchOrgMetaWithDualRead:async()=>({content:{members:[{handle:'verified-tester',roles:['member']}]}})
};
window.taskOps={getAllTasks:async()=>[
  {id:90,organizationId:'hypenosys',title:'Mission task',estado:'Working',blocked_by:[]},
  {id:97,organizationId:'hypenosys',title:'Observatory task',estado:'Pending',blocked_by:[]},
  {id:99,organizationId:'hypenosys',title:'E2E task',estado:'Pending',blocked_by:[]}
]};
`;
function fixtureRun(head=sha){
  return {name:'Deploy Hypenosys Pages (dev)',path:'.github/workflows/deploy-dev-pages.yml',
    head_branch:'develop',repository:{full_name:'hypenosys/hypenosys.github.io'},
    head_repository:{full_name:'hypenosys/hypenosys.github.io'},head_sha:head,
    id:123,status:'completed',conclusion:'success',updated_at:'2026-01-01T00:00:00Z'};
}
const panel=page=>page.locator('section.eco-card').filter({has:page.getByRole('heading',{name:'Service Health · evidencias y conexiones',exact:true})});
async function install(page,{head=sha,deny=false,hold=null}={}){
  const requests=[];
  await page.route('**/assets/javascript/github-api.js',r=>r.fulfill({contentType:'application/javascript',body:auth}));
  await page.route(api+'/branches/develop',async r=>{
    requests.push(r.request());
    await r.fulfill({json:{name:'develop',commit:{sha}},headers:{'access-control-allow-origin':'*'}});
  });
  await page.route(api+'/actions/workflows/deploy-dev-pages.yml/runs?branch=develop&per_page=1',async r=>{
    requests.push(r.request());
    if(hold)await hold;
    await r.fulfill({status:deny?403:200,json:{total_count:1,workflow_runs:[fixtureRun(head)]},headers:{'access-control-allow-origin':'*'}}).catch(()=>{});
  });
  return requests;
}
test('exact HEAD evidence, unknown private services and credential-free transport',async({page})=>{
  const requests=await install(page);
  await page.goto(origin+'/control/mission/');
  await expect(panel(page)).toContainText('Workflow de despliegue PASS para el HEAD observado');
  await expect(panel(page)).toContainText('N/D · sin fuente autorizada en este panel');
  await expect(panel(page).getByRole('link',{name:'Abrir ejecución original'})).toHaveAttribute('href','https://github.com/hypenosys/hypenosys.github.io/actions/runs/123');
  expect(requests).toHaveLength(3);
  for(const req of requests){
    const headers=await req.allHeaders();
    expect(headers.authorization).toBeUndefined();
    expect(headers.cookie).toBeUndefined();
    expect(req.method()).toBe('GET');
  }
});
test('other HEAD is not current deployment',async({page})=>{
  await install(page,{head:other});
  await page.goto(origin+'/control/mission/');
  await expect(panel(page)).toContainText('HEAD actual no acreditado');
});
test('failed remote evidence remains N/D',async({page})=>{
  await install(page,{deny:true});
  await page.goto(origin+'/control/mission/');
  await expect(panel(page)).toContainText('N/D · evidencia GitHub no disponible o inválida');
  await expect(panel(page).getByRole('link',{name:'Abrir ejecución original'})).toHaveCount(0);
});
test('unauthorized session does not query service evidence',async({page})=>{
  const requests=await install(page);
  await page.addInitScript(()=>window.__denied=true);
  await page.goto(origin+'/control/mission/');
  await expect(page.locator('#eco-loading')).toContainText('Acceso denegado');
  await expect(panel(page)).toHaveCount(0);
  expect(requests).toHaveLength(0);
});
test('workspace change discards pending evidence',async({page})=>{
  let release;
  const hold=new Promise(r=>release=r);
  const requests=await install(page,{hold});
  try{
    await page.goto(origin+'/control/mission/');
    await expect.poll(()=>requests.length).toBe(2);
    await page.evaluate(()=>{window.__scope='hais';window.dispatchEvent(new Event('workspaceChanged'));});
    await expect(page.locator('#eco-workspace')).toHaveText('hais');
    await expect(panel(page)).toHaveCount(0);
    release();
    await expect(page.locator('#eco-content')).toBeVisible();
    await expect(panel(page)).toHaveCount(0);
  }finally{release();}
});
test('fresh evidence expires without showing old SHA as current',async({page})=>{
  await page.clock.install();
  await install(page);
  await page.goto(origin+'/control/mission/');
  await expect(panel(page)).toContainText('Workflow de despliegue PASS para el HEAD observado');
  await page.clock.fastForward(61000);
  await expect(panel(page)).toContainText('Evidencia caducada; actualizar');
  await expect(panel(page)).not.toContainText(sha);
});
