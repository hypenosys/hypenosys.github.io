/* HYP-116 deterministic regression; runs without network or browser.
 * Run: node tests/test_kanban_repo_selector.cjs
 * Models select.value/selectedIndex semantics; actual browser E2E still required.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

(async () => {
  const select = {options:[], selectedIndex:-1,
    replaceChildren(){this.options=[];this.selectedIndex=-1;},
    appendChild(option){this.options.push(option);if(this.selectedIndex===-1 && this.options.length===1)this.selectedIndex=0;},
    addEventListener(){},
    get value(){return this.options[this.selectedIndex]?.value || '';},
    set value(value){this.selectedIndex=this.options.findIndex(option=>option.value===value);}
  };
  const context=vm.createContext({document:{getElementById:id=>id==='task-repo-input'?select:null,createElement:()=>({}),addEventListener(){}},console});
  context.window=context;
  for(const file of ['dashboard-modals.js','dashboard-tasks.js']){
    vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/javascript',file),'utf8'),context,{filename:file});
  }
  const results=JSON.parse(JSON.stringify(await vm.runInContext(`(async()=>{      const results = {};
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
      const legacy = {repository:null,repo:'Axlfc/tc'};
      results.legacyPreserve = readTaskRepoSelection({selectedIndex:-1},legacy)==='Axlfc/tc';
      const cleared = {...legacy,...taskRepoPatch(null,legacy)};
      results.legacyClear = cleared.repository===null && cleared.repo===null && !(cleared.repository||cleared.repo);
      const reassigned = {...legacy,...taskRepoPatch('Axlfc/connect-core',legacy)};
      results.legacyReassign = reassigned.repo===reassigned.repository && reassigned.repository==='Axlfc/connect-core';
      results.noNewAlias = !Object.hasOwn(taskRepoPatch('Axlfc/tc',original),'repo');
      window.getRepoDisplayName = () => 'Custom alias';
      window.userReposCache = [{full_name:'different/current',name:'current'}];
      populateRepoSelect({repository:'different/current'});
      results.aliasLabel = sel.options[sel.selectedIndex].textContent==='Custom alias · different/current';
      return results;})()`,context)));
    for (const name of ['originalImmediate','originalSave','originalAfterAsync','missingDoesNotErase','explicitUnassign','explicitReassign','casePreserved','emptyCache','staleIgnored','legacyPreserve','legacyClear','legacyReassign','noNewAlias','aliasLabel']) assert.equal(results[name],true,name);
    assert.deepEqual(results.choices.sort(),['','hypenosys/site','other/site','Axlfc/tc','Axlfc/connect-core'].sort());
    assert.deepEqual(results.lookups.sort(),['Axlfc/connect-core','denied/private','no-permission/repo','no-flag/repo'].sort());
    console.log('PASS HYP-116: 16 assertions; isolated select model; missing option, explicit unassign/reassign, canonical identity, authorized/denied external repos, stale response and empty cache.');

})().catch(error=>{console.error(error);process.exitCode=1;});
