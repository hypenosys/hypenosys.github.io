'use strict';
// Pure contract tests. These fixtures do not certify a live GitHub session or device.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root,p),'utf8');
const source = read('assets/javascript/github-api.js');
const start = source.indexOf('const READ_ONLY_EXTERNAL_TASK_WORKSPACES');
const end = source.indexOf('async function getExternalTaskSource', start);
assert.ok(start >= 0 && end > start);
const c = vm.createContext({});
vm.runInContext(source.slice(start,end),c);
const makeIssue = (owner = 'dot:boinabot', id = 'LAB-013', state = 'open') => ({
    number: 28, title: '['+id+'] Example <script> test', state, labels: [],
    assignees: [], created_at:'2026-12-14T00:00:00Z', updated_at:'2026-12-14T00:00:00Z',
    body: '<!-- afaces-lab:v1 owner='+owner+' priority=P1 milestone=M1 -->\n'+
          '## Objetivo y alcance\nFirst line\nSecond line\n\n'+
          '## Gestión\n- Responsable: '+owner+'\n- Revisor: dot:paco\n- Dependencias: LAB-001, LAB-002\n\n'+
          '## Criterios de aceptación\nEvidence line 1\nEvidence line 2\n\n'+
          '## Evidencia y cierre\n- [ ] Not a separate task\n'
});
const map = (issue, workspace='afaces-music-lab', repository='hypenosys/afaces_music_forge') =>
    JSON.parse(JSON.stringify(c.mapGitHubIssueToTasks(issue,workspace,repository)));
const t = map(makeIssue());
assert.equal(t.length,1);
assert.equal(t[0].id,'LAB-013');
assert.deepEqual(t[0].asignados,['dot:boinabot']);
assert.equal(t[0].reviewer,'dot:paco');
assert.equal(t[0].milestone,'M1');
assert.equal(t[0].prioridad,'High');
assert.deepEqual(t[0].blocked_by,['LAB-001','LAB-002']);
assert.equal(t[0].descripcion,'First line\nSecond line');
assert.equal(t[0].acceptance_criteria,'Evidence line 1\nEvidence line 2');
assert.equal(t[0].source.issue_number,28);
assert.equal(t[0].source.read_only,true);
assert.equal(t[0].estado,'Pending');
assert.ok(!t[0].title.includes('<script>'));
assert.equal(map(makeIssue('dot:paco','LAB-004','closed'))[0].estado,'OK');
assert.deepEqual(map(makeIssue('axlfc','LAB-001'))[0].asignados,['axlfc']);
assert.deepEqual(map(makeIssue('admin')),[]);
assert.deepEqual(map(makeIssue(),'afaces-music-lab','other/repo'),[]);
assert.deepEqual(map({...makeIssue(),title:'Unrelated Forge issue'}),[]);
assert.deepEqual(map({...makeIssue(),body:'No routing contract'}),[]);
const machine = map({...makeIssue(),title:'Other task',body:'- [x] REF-01 — Review\n- [ ] GOV-02 — Test',labels:[{name:'dot:paco'}]},'the-machine','hypenosys/the_machine');
assert.equal(machine.length,2);
assert.deepEqual(machine[0].asignados,['dot:paco']);
assert.equal(machine[0].estado,'OK');
assert.equal(machine[1].estado,'Pending');
const orgs = JSON.parse(read('_data/organizations.json')).organizations;
const matches = orgs.filter(o => o.id === 'afaces-music-lab');
assert.equal(matches.length,1);
const meta = JSON.parse(read('_data/orgs/afaces-music-lab/meta.json'));
assert.equal(meta.taskSource.repository,'hypenosys/afaces_music_forge');
assert.equal(meta.taskSource.readOnly,true);
assert.deepEqual(meta.members.map(m=>m.handle),['axlfc']);
assert.equal(matches[0].isExternalTaskSource,true);
assert.equal(fs.existsSync(path.join(root,'_data/orgs/afaces-music-lab/tasks.json')),false);
const config = read('assets/javascript/dashboard-config.js');
const cc = vm.createContext({window:{githubApi:{getActiveWorkspace:()=> 'afaces-music-lab'}}});
vm.runInContext(config.slice(0,config.indexOf('const STAGES')),cc);
assert.deepEqual(JSON.parse(JSON.stringify(cc.getKanbanDots())).map(d=>d.id),['dot:boinabot','dot:paco']);
assert.ok(JSON.parse(JSON.stringify(cc.getKanbanAssigneeOptions(t[0]))).every(x=>x.disabled));
assert.match(source,/READ_ONLY_EXTERNAL_TASK_WORKSPACES = new Set\(\['the-machine', 'afaces-music-lab'\]\)/);
assert.match(source,/source\.readOnly !== true/);
console.log('AFACES Lab pure projection contract OK; live private source requires authorized session.');
