const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
require('../assets/javascript/the-machine-deliveries.js');

const api = globalThis.theMachineDeliveries;
const task = Object.freeze({
  id: '45-DX-01', estado: 'Pending', organizationId: 'the-machine',
  source: Object.freeze({provider: 'github-issues', repository: 'hypenosys/the_machine',
    issue_number: 45, issue_item_key: 'DX-01', read_only: true})
});
const delivery = {commit: 'a'.repeat(40), summary: '<b>Texto literal de prueba</b>',
  author: 'Fixture de prueba', review: 'ready_for_qa'};
const fixture = {version: 1, cards: {'45-DX-01': delivery}};
function element() {
  return {children: [], append(...nodes) {this.children.push(...nodes);},
    setAttribute() {}, addEventListener() {}};
}
function documentFor(data) {
  return {getElementById(id) {
    return id === 'the-machine-delivery-registry' ? {value: JSON.stringify(data)} : null;
  }, createElement: element};
}
const parent = {...task, id: 45, source: {...task.source, issue_item_key: null}};
const neighbor = {...task, id: '45-DX-02', source: {...task.source, issue_item_key: 'DX-02'}};

test('finds the exact DX-01 fixture', () =>
  assert.equal(api.lookup(fixture, task), delivery));
test('does not attach the fixture to the parent issue', () =>
  assert.equal(api.lookup(fixture, parent), null));
test('does not attach the fixture to DX-02 or another issue', () => {
  assert.equal(api.lookup(fixture, neighbor), null);
  assert.equal(api.lookup(fixture, {...task, id: '46-DX-01', source: {...task.source, issue_number: 46}}), null);
});
test('does not attach evidence across organizations or sources', () => {
  assert.equal(api.lookup(fixture, {...task, organizationId: 'hais'}), null);
  assert.equal(api.lookup(fixture, {...task, source: {...task.source, repository: 'hypenosys/docs'}}), null);
});
test('rejects malformed commits, review states and unknown registry versions', () => {
  assert.equal(api.lookup({...fixture, version: 2}, task), null);
  for (const change of [{commit: 'javascript:invalid'}, {review: 'complete'}]) {
    assert.equal(api.lookup({version: 1, cards: {[task.id]: {...delivery, ...change}}}, task), null);
  }
});
test('renders the same literal evidence in independent document instances', () => {
  for (const doc of [documentFor(fixture), documentFor(fixture)]) {
    const dx = element(), other = element();
    api.render(doc, dx, task);
    api.render(doc, other, neighbor);
    assert.equal(dx.children[0].children[1].textContent, delivery.summary);
    assert.match(dx.children[0].children[2].children[1].href, /^https:\/\/github\.com\/hypenosys\/the_machine\/tree\/a{40}$/);
    assert.equal(other.children.length, 0);
  }
});
test('routes only DX-01 to QA and leaves its source state intact', () => {
  const columns = [{id: 'backlog', states: ['Pending']}, {id: 'qa', states: ['In Review']}];
  const code = fs.readFileSync(path.join(__dirname, '../assets/javascript/dashboard-kanban.js'), 'utf8');
  const ctx = vm.createContext({window: {theMachineDeliveries: api, githubApi: {getActiveWorkspace: () => 'the-machine'}},
    document: documentFor(fixture), KANBAN_COLUMNS: columns});
  vm.runInContext(code, ctx);
  assert.equal(ctx.getTaskColumn(task), 'qa');
  assert.equal(ctx.getTaskColumn(neighbor), 'backlog');
  assert.equal(task.estado, 'Pending');
});
test('the committed registry is empty before the real handoff', () =>
  assert.deepEqual(require('../_data/the_machine_deliveries.json'), {version: 1, cards: {}}));
