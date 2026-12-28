/* HYP-116 regression: real DOM, isolated task data and mocked GitHub access.
 * Run: node tests/test_kanban_repo_selector_browser.cjs
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');


// Open the actual editor and execute its actual save path against a synthetic
// in-memory repository. Two independent browser contexts mimic a fresh session;
// nothing is written to GitHub or DEV. All remote lookups use explicit fixtures.
async function fixtureSession(browser, stored, edit) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.route('**/*', route => route.abort());
    const inputIds = [
      'task-id-input','task-title-input','task-desc-input','task-rama-input',
      'task-type-input','task-priority-input','task-milestone-input','task-topic-input',
      'task-section-input','task-status-input','task-completion-input','task-resolver-input',
      'task-detector-input','task-email-responsable-input','task-emails-asignados-input',
      'task-start-date-input','task-due-date-input','task-est-hours-input','task-points-input',
      'task-acceptance-input','task-blocks-input','task-blocked-by-input','task-new-comment-input'
    ];
    const divIds = ['task-modal-title','task-acceptance-preview','task-changelog-container',
      'task-changelog-chevron','task-asignados-container','create-task-modal'];
    await page.setContent(inputIds.map(id=>'<input id="'+id+'">').join('') +
      divIds.map(id=>'<div id="'+id+'"></div>').join('') + '<select id="task-repo-input"></select>');
    for (const file of ['dashboard-modals.js','dashboard-tasks.js']) {
      await page.addScriptTag({path:path.join(__dirname,'../assets/javascript',file)});
    }
    return await page.evaluate(async ({stored,edit})=>{
      const clone = obj=>JSON.parse(JSON.stringify(obj));
      let persisted = clone(stored);
      let writes = 0;
      const errors = [];
      window.currentTasks = [clone(persisted),{id:2,organizationId:'hypenosys',repository:'Axlfc/connect-core'},
        {id:3,organizationId:'hypenosys',repository:'denied/private'}];
      window.userReposCache = [{full_name:'hypenosys/site',name:'site'}];
      window.githubApi = {
        getActiveWorkspace:()=> 'hypenosys',
        getRepo:async name=>{
          if (name==='denied/private') throw new Error('403');
          return {full_name:name,permissions:{pull:true}};
        },
        updateTask:async (id,delta)=>{
          if (String(id)!==String(persisted.id)) throw new Error('wrong fixture');
          writes++;
          persisted=clone({...persisted,...delta});
        }
      };
      // Stub unrelated application services, not the editor/repository functions.
      window.populateMemberSelects=()=>{};
      window.updateBranchList=()=>{};
      window.marked={parse:s=>s};
      window.resolveTaskTitles=()=>{};
      window.renderChangeLog=()=>{};
      window.renderModalArrays=()=>{};
      window.renderImagePreviews=()=>{};
      window.pendingImages=[];
      window.sameTaskId=(a,b)=>String(a)===String(b);
      window.isTheMachineDotRoutingTask=()=>false;
      window.readKanbanAssignees=(_el,task)=>task.asignados||[];
      window.showToast=(msg,level)=>{if(level==='error')errors.push(msg);};
      window.UI_STRINGS={saving:'Saving'};
      window.uploadPendingImages=async()=>{};
      window.diffTasks=()=>[];
      window.refreshDashboardData=async()=>{window.currentTasks[0]=clone(persisted);};
      openEditTaskModal(stored.id);
      const sel=document.getElementById('task-repo-input');
      const opened=sel.value;
      // Await external choices deterministically by running the same population
      // routine; it invalidates stale requests from the initial editor opening.
      await populateRepoSelect(window.currentTasks[0]);
      const options=[...sel.options].map(o=>o.value);
      if (edit===null) sel.value='';
      else if (edit==='Axlfc/connect-core') sel.value=edit;
      else if (edit==='description') document.getElementById('task-desc-input').value='edited fixture';
      if(edit!==undefined) await handleCreateTask();
      return {opened,options,persisted,writes,errors,readback:currentTasks[0].repository||currentTasks[0].repo||null};
    }, {stored,edit});
  } finally {await context.close();}
}

async function verifyFixtureRoundTrip(browser){
  const legacy={id:10001,organizationId:'hypenosys',repository:null,repo:'Axlfc/tc',
    title:'Disposable fixture',descripcion:'before',estado:'Pending',rama:'fixture',task_type:'bug',
    prioridad:'Major',milestone:'M1',acceptance_criteria:'fixture acceptance',
    external_links:[{label:'Fixture',url:'https://example.invalid/fixture'}],asignados:['dot:boinabot']};
  const save = await fixtureSession(browser,legacy,'description');
  assert.equal(save.opened,'Axlfc/tc');
  assert.equal(save.writes,1);
  assert.deepEqual(save.errors,[]);
  assert.equal(save.persisted.repository,'Axlfc/tc');
  assert.equal(save.persisted.repo,'Axlfc/tc');
  assert.equal(save.persisted.id,legacy.id);
  assert.equal(save.persisted.descripcion,'edited fixture');
  assert.equal(save.persisted.estado,legacy.estado);
  assert.deepEqual(save.persisted.external_links,legacy.external_links);
  assert.equal(save.persisted.acceptance_criteria,legacy.acceptance_criteria);
  assert.ok(save.options.includes('Axlfc/connect-core'));
  assert.ok(!save.options.includes('denied/private'));

  const clear = await fixtureSession(browser,save.persisted,null);
  assert.equal(clear.opened,'Axlfc/tc');
  assert.equal(clear.writes,1);
  assert.equal(clear.persisted.repository,null);
  assert.equal(clear.persisted.repo,null);
  assert.equal(clear.readback,null);
  assert.deepEqual(clear.errors,[]);

  const reassign = await fixtureSession(browser,clear.persisted,'Axlfc/connect-core');
  assert.equal(reassign.opened,'');
  assert.equal(reassign.persisted.repository,'Axlfc/connect-core');
  assert.equal(reassign.persisted.repo,'Axlfc/connect-core');
  assert.equal(reassign.readback,'Axlfc/connect-core');
  assert.deepEqual(reassign.errors,[]);

  const reload = await fixtureSession(browser,reassign.persisted,undefined);
  assert.equal(reload.opened,'Axlfc/connect-core');
  assert.equal(reload.writes,0);
  assert.equal(reload.persisted.id,legacy.id);
  assert.equal(reload.persisted.estado,legacy.estado);
  assert.deepEqual(reload.persisted.external_links,legacy.external_links);
  console.log('PASS HYP-116: actual editor + save handler, fixture persistence, legacy unassign/reassign, isolated context reload, denied repo excluded.');
}

(async () => {
  const browser = await chromium.launch({ headless:true, ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {}), args:['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    await page.setContent('<select id="task-repo-input"></select>');
    await page.addScriptTag({path:path.join(__dirname,'../assets/javascript/dashboard-modals.js')});
    await page.addScriptTag({path:path.join(__dirname,'../assets/javascript/dashboard-tasks.js')});
    const results = await page.evaluate(async () => {
      const results = {};
      const sel = document.getElementById('task-repo-input');
      const original = {id:123,organizationId:'hypenosys',repository:'Axlfc/tc'};
      window.userReposCache = [{full_name:'hypenosys/site'},{full_name:'Hypenosys/SITE'},{full_name:'other/site'}];
      window.currentTasks = [original,
        {organizationId:'hypenosys',repository:'Axlfc/connect-core'},
        {organizationId:'hypenosys',repository:'axlfc/CONNECT-CORE'},
        {organizationId:'hypenosys',repository:'denied/private'},
        {organizationId:'hypenosys',repository:'no-permission/repo'},
        {organizationId:'hypenosys',repository:'no-flag/repo'},
        {organizationId:'hypenosys',repository:'other-org/repo',source:{read_only:true}},
        {organizationId:'different',repository:'different/repo'}];
      let calls = [];
      let ws = 'hypenosys';
      window.githubApi = {getActiveWorkspace:()=>ws,getRepo:async name=>{
        calls.push(name);
        if (name === 'denied/private') throw Error('403');
        if (name === 'no-permission/repo') return {full_name:name,permissions:{pull:false}};
        if (name === 'no-flag/repo') return {full_name:name};
        return {full_name:name,permissions:{pull:true}};
      }};
      const values = () => [...sel.options].map(o=>o.value);
      const pending = populateRepoSelect(original);
      results.originalImmediate = sel.value === original.repository;
      results.originalSave = readTaskRepoSelection(sel,original) === original.repository;
      await pending;
      results.choices = values();
      results.lookups = calls.slice();
      results.originalAfterAsync = sel.value === original.repository;
      sel.value = 'missing/option';
      results.missingDoesNotErase = sel.selectedIndex === -1 && readTaskRepoSelection(sel,original) === original.repository;
      sel.value = '';
      results.explicitUnassign = sel.selectedIndex >= 0 && readTaskRepoSelection(sel,original) === null;
      sel.value = 'Axlfc/connect-core';
      results.explicitReassign = readTaskRepoSelection(sel,original) === 'Axlfc/connect-core';
      window.userReposCache = [{full_name:'axlfc/TC'},{full_name:'AXLFC/tc'}];
      await populateRepoSelect(original);
      results.casePreserved = sel.value === original.repository && values().filter(v=>v.toLowerCase()==='axlfc/tc').length === 1;
      window.userReposCache = [];
      window.currentTasks = [original];
      await populateRepoSelect(original);
      results.emptyCache = sel.value === original.repository && readTaskRepoSelection(sel,original) === original.repository;
      // A late external response from another modal cannot modify the new selector.
      let release;
      window.currentTasks = [...window.currentTasks,{organizationId:'hypenosys',repository:'late/repo'}];
      window.githubApi.getRepo = () => new Promise(resolve=>{release=resolve;});
      const stale=populateRepoSelect(original);
      window.currentTasks = [];
      ws='different';
      await populateRepoSelect({id:2,organizationId:'different',repository:'different/current'});
      release({full_name:'late/repo',permissions:{pull:true}});
      await stale;
      results.staleIgnored = !values().includes('late/repo') && sel.value === 'different/current';
      return results;
    });
    for (const name of ['originalImmediate','originalSave','originalAfterAsync','missingDoesNotErase','explicitUnassign','explicitReassign','casePreserved','emptyCache','staleIgnored']) assert.equal(results[name],true,name);
    assert.deepEqual(results.choices.sort(),['','hypenosys/site','other/site','Axlfc/tc','Axlfc/connect-core'].sort());
    assert.deepEqual(results.lookups.sort(),['Axlfc/connect-core','denied/private','no-permission/repo','no-flag/repo'].sort());
    console.log('PASS HYP-116: 11 assertions; real Chromium DOM; missing option, explicit unassign/reassign, canonical identity, authorized/denied external repos, stale response and empty cache.');
    await verifyFixtureRoundTrip(browser);
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
