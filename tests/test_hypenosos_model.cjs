const { test } = require('node:test');
const assert = require('node:assert/strict');
const model = require('../assets/javascript/hypenosys-os-model.js');

const tasks=[
  {id:88,title:'Contracts',estado:'Pending',prioridad:'Critical',blocked_by:[],change_log:[
    {timestamp:'2026-11-06T10:00:00.000Z',author_login:'alex',field:'status',new_value:'Pending'}]},
  {id:90,title:'Mission Control',estado:'Working',prioridad:'Major',blocked_by:[88]},
  {id:91,title:'Task Flow',estado:'In Review',prioridad:'Critical',blocked_by:[]},
  {id:92,title:'Approvals',estado:'OK',prioridad:'Minor',blocked_by:[]},
  {id:93,title:'Other',estado:'Obsolete',prioridad:'Medium',blocked_by:[]},
  {id:94,title:'External blocked',estado:'Pending',prioridad:'Medium',blocked_by:[999]},
];
test('task status grouping never bypasses incomplete or missing dependencies',()=>{
  assert.equal(model.stage(tasks[1],tasks),'blocked');
  assert.deepEqual(model.unresolvedDependencies(tasks[5],tasks),['999']);
  assert.deepEqual(model.summary(tasks),{pending:1,working:0,review:1,blocked:2,done:1,obsolete:1});
});
test('dependency changes are reflected without duplicating tasks',()=>{
  const updated=tasks.map(t=>t.id===88?{...t,estado:'OK'}:t);
  assert.equal(model.stage(updated[1],updated),'working');
  assert.equal(tasks[0].estado,'Pending');
});
test('priorities and historical evidence remain deterministically ordered',()=>{
  assert.deepEqual(model.ordered([tasks[3],tasks[1],tasks[0]]).map(t=>t.id),[88,90,92]);
  assert.equal(model.activity(tasks,10).length,1);
  assert.deepEqual(model.taskEvents(tasks[0]).map(x=>x.kind),['change']);
});
test('a PR link is reference only and external/javascript links never become actions',()=>{
  assert.equal(model.safeArtifact('javascript:alert(1)'),null);
  assert.equal(model.safeArtifact('https://github.com.evil.test/hypenosys/repo/pull/22'),null);
  assert.equal(model.safeArtifact('https://github.com/hypenosys/test/pull/22'),'https://github.com/hypenosys/test/pull/22');
  const task={external_links:[
    {url:'https://github.com/hypenosys/test/pull/22'},
    {url:'https://github.com/hypenosys/test/pull/22'},
    {url:'https://github.com/hypenosys/test/blob/develop/README.md'},
  ]};
  assert.deepEqual(model.taskArtifacts(task).map(x=>x.label),['PR referenciada (merge no verificado)']);
});
test('comments and events are metadata; do not fabricate external confirmations',()=>{
  const sample={id:100,fecha:'2026-11-06',change_log:[
    {timestamp:'2026-11-06T12:00:00.000Z',field:'estado',old_value:'Pending',new_value:'Working',author_login:'axlfc'}],
    comments:[{timestamp:'2026-11-06T12:05:00.000Z',body:'Revisar CI',author_login:'axlfc'}]
  };
  const timeline=model.taskEvents(sample);
  assert.equal(timeline.length,3);
  assert.equal(timeline.at(-1).label,'Nota de tarea');
});

test('task deep links bind exact workspace and never select a different missing task',()=>{
  assert.equal(model.taskHref(96,'hypenosys'),'/control/task-flow/?task=96&workspace=hypenosys');
  assert.equal(model.taskHref('javascript:alert(1)','hypenosys'),null);
  assert.equal(model.selectTaskTarget(tasks,'90','hypenosys','hypenosys'),tasks[1]);
  assert.equal(model.selectTaskTarget(tasks,'90','hais','hypenosys'),null);
  assert.equal(model.selectTaskTarget(tasks,'999','hypenosys','hypenosys'),null);
  assert.equal(model.selectTaskTarget([...tasks,tasks[1]],'90',null,'hypenosys'),null);
});
test('module work item is an explicit scoped reference, not a guessed title match',()=>{
  const t={id:96,organizationId:'hypenosys',title:'[Ecosystem 2.0] Sandbox Lab — Experimentos'};
  assert.equal(model.moduleTask([t],'hypenosys','sandbox'),t);
  assert.equal(model.moduleTask([t],'hais','sandbox'),null);
  assert.equal(model.moduleTask([{...t,title:'Other'}],'hypenosys','sandbox'),null);
});
test('TC links are explicit project references on fixed dev origin, no access inferred',()=>{
  const u='https://dev.tc.hypenosys.com/dashboard/files?project=abc-123';
  assert.deepEqual(model.tcProjectReferences([{id:88,external_links:[{url:u},{url:u}]},{id:90,external_links:[{url:u}]}]),[{id:'abc-123',url:u,taskIds:['88','90']}]);
  for(const bad of [u+'&project=other',u+'&action=new-project',u.replace('dev.tc','evil.tc'),u.replace('https:','http:'),u+'#foo','https://dev.tc.hypenosys.com/dashboard/files','https://dev.tc.hypenosys.com/dashboard/files?project=../secret'])assert.equal(model.tcProjectReference(bad),null);
});

test('TC picker message requires exact origin, window, nonce, schema and expiry',()=>{
  const popup={},nonce='12345678-1234-4234-8234-123456789abc';
  const event={source:popup,origin:'https://dev.tc.hypenosys.com',data:{type:'hypenosys.tc-project-reference.v1',nonce,projectId:'project-1'}};
  assert.deepEqual(model.pickerMessage(event,popup,nonce,100,99),{id:'project-1',url:'https://dev.tc.hypenosys.com/dashboard/files?project=project-1'});
  for(const bad of [{...event,source:{}},{...event,origin:'https://evil.test'},{...event,data:{...event.data,nonce:'wrong'}},{...event,data:{...event.data,projectId:'../secret'}},{...event,data:{...event.data,token:'private'}}])assert.equal(model.pickerMessage(bad,popup,nonce,100,99),null);
  assert.equal(model.pickerMessage(event,popup,nonce,100,100),null);
});
