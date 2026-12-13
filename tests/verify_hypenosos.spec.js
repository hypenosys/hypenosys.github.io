const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { createContext, runInContext } = require('node:vm');
const { resolve } = require('node:path');

const fakeRepoApi = `
window.githubApi = {
  getAuthToken: () => 'ghp_mock_test_only',
  clearAuth: () => {},
  validateToken: async () => ({
    valid: !window.__HY_UNAUTHORIZED__,
    user: { login: 'verified-tester', isTeamMember: true, avatar_url: 'https://example.test/avatar.png' }
  }),
  getActiveWorkspace: () => 'hypenosys',
  fetchOrgMetaWithDualRead: async () => ({
    content: { members: [{ handle: 'verified-tester', roles: ['member'] }] }
  })
};
window.taskOps = {
  getAllTasks: async () => [
    { id: 88, organizationId: 'hypenosys', title: 'Contrato', estado: 'Pending', prioridad: 'Critical', blocked_by: [], asignados: ['verified-tester'], change_log: [{timestamp: '2026-11-06T19:00:00Z', author_login: 'verified-tester', field: 'created', new_value: 'registered'}] },
    { id: 90, organizationId: 'hypenosys', title: 'Mission task', estado: 'Working', prioridad: 'Major', blocked_by: [88], asignados: ['verified-tester'] },
    { id: 91, organizationId: 'hypenosys', title: 'Task Flow task', estado: 'In Review', prioridad: 'Critical', blocked_by: [], asignados: ['verified-tester'], pull_request_url: 'https://github.com/hypenosys/hypenosys.github.io/pull/470' },
    { id: 92, organizationId: 'other-org', title: 'Private other workspace', estado: 'Pending', blocked_by: [], asignados: [] },
  ]
};
`;

test.beforeEach(async ({ page }) => {
  await page.route('https://api.github.com/repos/hypenosys/hypenosys.github.io/branches/develop', r=>r.abort());
  await page.route('https://api.github.com/repos/hypenosys/hypenosys.github.io/actions/workflows/deploy-dev-pages.yml/runs?branch=develop&per_page=1',r=>r.abort());
  await page.route('**/assets/javascript/github-api.js', route => route.fulfill({
    status: 200, contentType: 'application/javascript', body: fakeRepoApi
  }));
});

test('Mission Control shows authorized workspace data and dependency blockers', async ({ page }) => {
  await page.goto('http://localhost:4000/control/mission/');
  await expect(page.locator('#eco-content')).toBeVisible();
  await expect(page.getByText('Cola priorizada · origen Hypenosys')).toBeVisible();
  await expect(page.getByText('Mission task').first()).toBeVisible();
  await expect(page.getByText('Actividad registrada')).toBeVisible();
  await expect(page.getByText('Private other workspace')).toHaveCount(0);
  await expect(page.getByText('Espera #88')).toBeVisible();
  await page.getByRole('link', { name: /#90 · Mission task/ }).click();
  await expect(page).toHaveURL(/\/control\/task-flow\/\?task=90/);
  await expect(page.locator('.eco-task-detail h2')).toContainText('Mission task');
});

test('Task Flow navigates real task inspector without inventing merge state', async ({ page }) => {
  await page.goto('http://localhost:4000/control/task-flow/?task=91');
  await expect(page.locator('#eco-content')).toBeVisible();
  await expect(page.locator('.eco-task-detail h2')).toContainText('Task Flow task');
  await expect(page.getByRole('link', { name: 'PR referenciada (merge no verificado)' })).toBeVisible();
  await page.getByRole('button', { name: /#90 · Mission task/ }).click();
  await expect(page).toHaveURL(/\?task=90/);
  await expect(page.locator('.eco-task-detail')).toContainText('Dependencias pendientes');
  await expect(page.locator('.eco-task-detail')).toContainText('#88');
});

test('unauthorized users never see task data', async ({ page }) => {
  await page.addInitScript(() => { window.__HY_UNAUTHORIZED__ = true; });
  await page.goto('http://localhost:4000/control/mission/');
  await expect(page.locator('#eco-loading')).toContainText('Acceso denegado');
  await expect(page.locator('#eco-content')).toBeHidden();
  await expect(page.getByText('Mission task')).toHaveCount(0);
});

test('the shared authenticated avatar opens the account menu on desktop and mobile', async ({ page }) => {
  await page.goto('http://localhost:4000/control/mission/');
  await expect(page.locator('#eco-content')).toBeVisible();
  await expect(page.locator('#userDropdown')).toContainText('verified-tester');
  await expect(page.locator('#userDropdown img')).toHaveAttribute('src', 'https://example.test/avatar.png');
  await page.setViewportSize({ width: 390, height: 840 });
  const toggle=page.locator('#gh-mobile-account-toggle');
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(page.locator('#gh-mobile-account-menu')).toBeVisible();
  await expect(page.locator('.gh-mobile-account-name')).toContainText('verified-tester');
});

test('THE MACHINE Organization Hub shows canonical read-only TC/GitHub links, without fake sync status', async ({ page }) => {
  await page.route('**/assets/javascript/github-api.js', route => route.fulfill({
    status: 200, contentType: 'application/javascript',
    body: fakeRepoApi.replace(
      "getActiveWorkspace: () => 'hypenosys'",
      "getActiveWorkspace: () => 'the-machine'"
    ),
  }));
  await page.goto('http://localhost:4000/organizations/hub/');
  await expect(page.getByText('THE MACHINE · integración TC / GitHub')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Abrir proyectos en TC (dev)' }))
    .toHaveAttribute('href', 'https://dev.tc.hypenosys.com/dashboard/files');
  await expect(page.getByRole('link', { name: 'Consultar Issues originales' }))
    .toHaveAttribute('href', 'https://github.com/hypenosys/the_machine/issues');
  await expect(page.getByText('Espejo pendiente de verificación')).toBeVisible();
  await expect(page.getByText('Estado de TC en vivo: no consultado desde este panel', { exact: false })).toBeVisible();
});

test('Kanban assigns and filters task-only Dots without turning them into human roles', async ({ page }) => {
  const origin = 'http://localhost:4000';
  await page.route(origin + '/kanban-dots-fixture', route => route.fulfill({
    contentType: 'text/html; charset=utf-8',
    body: '<!doctype html><meta charset="utf-8"><style>.hidden{display:none}</style>' +
      '<div id="member-filters-bar" style="width: 2400px"><div id="member-filters"></div></div>' +
      '<div id="kanban-filter-container" data-initialized="true"><div id="kanban-filter-bar"></div></div>' +
      '<select id="task-resolver-input"></select><select id="task-detector-input"></select>' +
      '<div id="task-asignados-container"></div><div id="assignment-modal">' +
      '<div id="assignment-list"></div><button id="assignment-save-btn">Guardar asignación</button></div>' +
      '<div id="create-task-modal"><input id="task-id-input"></div><div id="kanban-board"></div>'
  }));
  await page.route('https://github.com/**/*.png', route => route.abort());
  await page.goto(origin + '/kanban-dots-fixture');
  for (const module of ['dashboard-config', 'dashboard-kanban', 'dashboard-tasks', 'dashboard-modals', 'dashboard-ui']) {
    await page.addScriptTag({ url: origin + '/assets/javascript/' + module + '.js' });
  }
  await page.evaluate(() => {
    window.fixtureWorkspace = 'hypenosys';
    currentTasks = [
      { id: 501, title: 'Tarea compartida', estado: 'Pending', asignados: ['axlfc', 'previous-assignee'] },
      { id: 502, title: 'Tarea solo humana', estado: 'Pending', asignados: ['axlfc'] },
      { id: 503, title: 'Paco es texto, no una asignación', estado: 'Pending', asignados: [], resuelto_por: 'Paco' },
      { id: 504, title: 'Solo BoinaBot', estado: 'Pending', asignados: ['dot:boinabot'] },
      { id: 505, title: 'Solo Paco', estado: 'Pending', asignados: ['dot:paco'] }
    ];
    window.githubApi = {
      getActiveWorkspace: () => window.fixtureWorkspace,
      updateTask: async (id, patch) => {
        Object.assign(currentTasks.find(task => task.id === id), patch);
        window.fixtureSaved = { id, patch };
      }
    };
    window.kanbanUI = {
      expandedCards: new Set(),
      renderCard: task => '<article><p>' + task.title + '</p></article>'
    };
    window.showToast = () => {};
    window.renderDashboard = () => { renderMemberToggles(); renderKanbanFilters(); renderKanbanBoard(); };
    window.refreshDashboardData = async () => window.renderDashboard();
    populateMemberSelects(currentTasks[0]);
    renderDashboard();
  });

  const selector = page.locator('#task-asignados-container');
  await expect(selector.getByRole('checkbox', { name: 'BoinaBot · Dot' })).toHaveValue('dot:boinabot');
  await expect(selector.getByRole('checkbox', { name: 'Paco · Dot' })).toHaveValue('dot:paco');
  await expect(selector.getByRole('checkbox', { name: 'Axel', exact: true })).toBeChecked();
  for (const id of ['task-resolver-input', 'task-detector-input']) {
    await expect(page.locator('#' + id + ' option', { hasText: /Paco|BoinaBot/ })).toHaveCount(0);
  }

  await selector.getByRole('checkbox', { name: 'BoinaBot · Dot' }).check();
  expect(await page.evaluate(() => readKanbanAssignees(document.getElementById('task-asignados-container'), currentTasks[0])))
    .toEqual(['axlfc', 'dot:boinabot', 'previous-assignee']);

  await page.evaluate(() => openAssignmentModal(501));
  const quick = page.locator('#assignment-list');
  await quick.getByRole('checkbox', { name: 'BoinaBot · Dot' }).check();
  await quick.getByRole('checkbox', { name: 'Paco · Dot' }).check();
  await expect(quick.locator('img[src*="dot:"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Guardar asignación' }).click();
  await expect.poll(() => page.evaluate(() => window.fixtureSaved)).toEqual({
    id: 501, patch: { asignados: ['axlfc', 'dot:boinabot', 'dot:paco', 'previous-assignee'] }
  });
  await expect(page.locator('#card-501')).toContainText('BoinaBot · Dot');
  await expect(page.locator('#card-501')).toContainText('Paco · Dot');
  await page.evaluate(() => openAssignmentModal(501));
  await expect(quick.getByRole('checkbox', { name: 'Paco · Dot' })).toBeChecked();

  const top = page.locator('#member-filters');
  await expect(top.getByRole('button', { name: 'Axel', exact: true })).toBeVisible();
  for (const name of ['🤖Paco', '🤖BoinaBot']) {
    await top.getByRole('button', { name, exact: true }).click();
    await expect(top.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#card-501')).toBeVisible();
    const [own, other] = name === '🤖Paco' ? [505, 504] : [504, 505];
    await expect(page.locator(`#card-${own}`)).toBeVisible();
    await expect(page.locator(`#card-502, #card-503, #card-${other}`)).toHaveCount(0);
    await top.getByRole('button', { name: /Todos/ }).click();
    await expect(page.locator('#card-502, #card-503')).toHaveCount(2);
  }

  const filters = page.locator('#kanban-filter-bar');
  await filters.getByRole('button', { name: 'Paco', exact: true }).click();
  await expect(filters.getByRole('button', { name: 'Paco', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#card-501')).toBeVisible();
  await expect(page.locator('#card-502, #card-503')).toHaveCount(0);
  await filters.getByRole('button', { name: /Limpiar todo/ }).click();
  await expect(page.locator('#card-502, #card-503')).toHaveCount(2);

  for (const [workspace, count] of [['hais', 2], ['personal', 0], ['the-machine', 2]]) {
    await page.evaluate(scope => {
      window.fixtureWorkspace = scope;
      populateMemberSelects();
      renderMemberToggles();
      renderKanbanFilters();
    }, workspace);
    await expect(selector.locator('input[value^="dot:"]')).toHaveCount(workspace === 'the-machine' ? 0 : count);
    await expect(filters.getByRole('button', { name: /^(BoinaBot|Paco)$/ })).toHaveCount(count);
    await expect(top.getByRole('button', { name: /^🤖(BoinaBot|Paco)$/ })).toHaveCount(count);
    if (workspace === 'hais') {
      await expect(top.getByRole('button', { name: '🤖Paco', exact: true })).toHaveAttribute('aria-description', 'Supervisión y validación');
      await expect(top.getByRole('button', { name: '🤖BoinaBot', exact: true })).toHaveAttribute('aria-description', 'Ejecución de tareas');
    }
    await expect(top.getByRole('button', { name: 'Axel', exact: true })).toBeVisible();
  }
  // Evaluate the source mapper independently of the mocked browser connector.
  const storage = { getItem: () => null };
  const ctx = createContext({ window: {}, localStorage: storage, sessionStorage: storage,
    console: { log: () => {}, warn: () => {}, error: () => {} } });
  runInContext(readFileSync(resolve(__dirname, '../assets/javascript/github-api.js'), 'utf8'), ctx);
  const mapIssue = runInContext('mapGitHubIssueToTask', ctx);
  const issue = { number: 601, state: 'open', title: 'Revisión documental',
    labels: [{ name: 'dot:paco' }, { name: 'dot:boinabot-extra' }], assignees: [{ login: 'Axlfc' }] };
  const mapped = mapIssue(issue, 'the-machine', 'hypenosys/the_machine', null);
  const unlabelled = mapIssue({ ...issue, number: 602, title: 'Sin ruta de revisión', labels: [] },
    'the-machine', 'hypenosys/the_machine', null);
  expect([...mapped.asignados]).toEqual(['axlfc', 'dot:paco']);
  expect(mapped.source.read_only).toBe(true);
  const apiCalls = [];
  ctx.fetch = async (url, opts = {}) => {
    apiCalls.push([url, opts.method || 'GET', opts.body ? JSON.parse(opts.body) : null]);
    return { ok: true, json: async () => ({ ...issue, labels: [...issue.labels, { name: 'keep-me' }] }) };
  };
  ctx.localStorage.getItem = key => key === 'gh_access_token' ? 'test-token-only' : null;
  runInContext(`getActiveWorkspace = () => 'the-machine';
    getExternalTaskSource = async () => ({readOnly:true, repository:'hypenosys/the_machine'});`, ctx);
  const setDots = runInContext('setTheMachineIssueDots', ctx);
  await setDots(601, ['dot:paco'], ['dot:boinabot']);
  const issueUrl = 'https://api.github.com/repos/hypenosys/the_machine/issues/601';
  expect(apiCalls).toEqual([
    [issueUrl, 'GET', null],
    [issueUrl + '/labels', 'POST', { labels: ['dot:boinabot'] }],
    [issueUrl + '/labels/dot%3Apaco', 'DELETE', null]
  ]);
  const invalidSelection = await setDots(601, ['dot:paco'], ['keep-me'])
    .then(() => null, err => err.message);
  expect(invalidSelection).toContain('Selección de Dots inválida');
  expect(apiCalls).toHaveLength(3);
  expect([...mapIssue(issue, 'the-machine', 'hypenosys/HAIS', null).asignados]).toEqual(['axlfc']);
  expect([...mapIssue(issue, 'hais', 'hypenosys/the_machine', null).asignados]).toEqual(['axlfc']);
  await page.evaluate(tasks => {
    window.fixtureWorkspace = 'the-machine';
    currentTasks = tasks;
    renderDashboard();
  }, [mapped, unlabelled]);
  await top.getByRole('button', { name: '🤖Paco', exact: true }).click();
  await expect(page.locator('#card-601')).toBeVisible();
  await expect(page.locator('#card-602')).toHaveCount(0);
  await top.getByRole('button', { name: /Todos/ }).click();
  await page.evaluate(() => {
    populateMemberSelects(currentTasks[0]);
    document.getElementById('task-id-input').value = '601';
    window.githubApi.setTheMachineIssueDots = async (id, previous, selected) => {
      window.fixtureIssueLabels = {id, previous, selected};
    };
    window.githubApi.updateTask = async () => { throw new Error('writes local tasks'); };
  });
  await expect(selector.getByRole('checkbox', { name: 'Axel', exact: true })).toBeDisabled();
  await expect(selector.getByRole('checkbox', { name: 'Paco · Dot' })).toBeChecked();
  await selector.getByRole('checkbox', { name: 'Paco · Dot' }).uncheck();
  await selector.getByRole('checkbox', { name: 'BoinaBot · Dot' }).check();
  await page.evaluate(() => handleCreateTask());
  expect(await page.evaluate(() => window.fixtureIssueLabels)).toEqual({id: 601, previous: ['dot:paco'], selected: ['dot:boinabot']});
  await page.evaluate(() => {
    window.fixtureWorkspace = 'hypenosys';
    populateMemberSelects({ source: { read_only: true }, asignados: [] });
  });
  await expect(selector.locator('input[value^="dot:"]')).toHaveCount(0);
});

test('Sandbox and graph task links open exact inspector, with missing dependency unlinked',async({page})=>{
  const extended=fakeRepoApi.replace("{ id: 92, organizationId: 'other-org'", "{ id: 96, organizationId: 'hypenosys', title: '[Ecosystem 2.0] Sandbox Lab — Experimentos', estado: 'Pending', blocked_by: [88,999], external_links: [{url:'https://dev.tc.hypenosys.com/dashboard/files?project=project-abc'}] }, { id: 92, organizationId: 'other-org'");
  await page.route('**/assets/javascript/github-api.js',r=>r.fulfill({contentType:'application/javascript',body:extended}));
  await page.goto('http://localhost:4000/labs/sandbox/');
  await page.getByRole('link',{name:/#96 ·/}).first().click();
  await expect(page).toHaveURL(/task=96&workspace=hypenosys/);
  await expect(page.locator('.eco-task-detail h2')).toContainText('Sandbox Lab');
  await expect(page.getByRole('link',{name:'Abrir proyecto TC project-abc'})).toHaveAttribute('href','https://dev.tc.hypenosys.com/dashboard/files?project=project-abc');
  await page.goto('http://localhost:4000/knowledge/graph/');
  await expect(page.locator('svg a[aria-label^="Abrir tarea #999"]')).toHaveCount(0);
  await page.locator('svg a[aria-label^="Abrir tarea #88"]').click();
  await expect(page.locator('.eco-task-detail h2')).toContainText('Contrato');
});
test('task target missing or wrong workspace never silently opens first task',async({page})=>{
  for(const query of ['task=999&workspace=hypenosys','task=88&workspace=hais']){
    await page.goto('http://localhost:4000/control/task-flow/?'+query);
    await expect(page.locator('.eco-task-detail')).toContainText('La tarea solicitada no está disponible');
    await expect(page.locator('.eco-task-detail h2')).toHaveCount(0);
  }
});
test('organization hub renders only explicit TC project references, not private workspace data',async({page})=>{
  const extended=fakeRepoApi.replace("pull_request_url: 'https://github.com/hypenosys/hypenosys.github.io/pull/470'","pull_request_url: 'https://github.com/hypenosys/hypenosys.github.io/pull/470', external_links: [{url:'https://dev.tc.hypenosys.com/dashboard/files?project=real-reference'}]").replace("title: 'Private other workspace'","external_links: [{url:'https://dev.tc.hypenosys.com/dashboard/files?project=private-other'}], title: 'Private other workspace'");
  await page.route('**/assets/javascript/github-api.js',r=>r.fulfill({contentType:'application/javascript',body:extended}));
  await page.goto('http://localhost:4000/organizations/hub/');
  await expect(page.getByRole('link',{name:'Abrir proyecto TC real-reference'})).toHaveAttribute('href','https://dev.tc.hypenosys.com/dashboard/files?project=real-reference');
  await expect(page.getByText('private-other')).toHaveCount(0);
  await expect(page.getByText(/No se ha consultado \/api\/projects/)).toBeVisible();
});

test('TC picker accepts only correlated selection and does not save a binding',async({page})=>{
  // Isolated browser protocol fixture, not a real TC session.
  await page.context().route('https://dev.tc.hypenosys.com/dashboard/hypenosys-project-picker?**',r=>r.fulfill({
    contentType:'text/html',body:'<!doctype html><button id="send">Select fixture project</button><script>document.getElementById("send").onclick=()=>opener.postMessage({type:"hypenosys.tc-project-reference.v1",nonce:new URLSearchParams(location.search).get("nonce"),projectId:"tc-fixture"}, "http://localhost:4000")</script>'
  }));
  await page.goto('http://localhost:4000/organizations/hub/');
  const [popup]=await Promise.all([page.waitForEvent('popup'),page.getByRole('button',{name:'Seleccionar en TC',exact:true}).click()]);
  await page.evaluate(()=>window.dispatchEvent(new MessageEvent('message',{origin:'https://dev.tc.hypenosys.com',data:{type:'hypenosys.tc-project-reference.v1',nonce:'wrong',projectId:'fake'}})));
  await expect(page.getByRole('textbox',{name:'Referencia seleccionada de TC'})).toHaveCount(0);
  await popup.getByRole('button',{name:'Select fixture project'}).click();
  await expect(page.getByRole('textbox',{name:'Referencia seleccionada de TC'})).toHaveValue('https://dev.tc.hypenosys.com/dashboard/files?project=tc-fixture');
  await expect(page.getByText('Referencia seleccionada en TC. No guardada;', {exact:false})).toBeVisible();
  await expect(page.getByRole('link',{name:'Abrir proyecto TC seleccionado'})).toHaveAttribute('href','https://dev.tc.hypenosys.com/dashboard/files?project=tc-fixture');
});
test('TC picker cancels when workspace changes during selection',async({page})=>{
  await page.context().route('https://dev.tc.hypenosys.com/dashboard/hypenosys-project-picker?**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><p>Fixture</p>'}));
  await page.goto('http://localhost:4000/control/task-flow/?task=91&workspace=hypenosys');
  const [popup]=await Promise.all([page.waitForEvent('popup'),page.getByRole('button',{name:'Seleccionar en TC',exact:true}).click()]);
  await page.evaluate(()=>window.dispatchEvent(new Event('workspaceChanged')));
  await expect(page.getByRole('button',{name:'Seleccionar en TC',exact:true})).toBeEnabled();
  await expect.poll(()=>popup.isClosed()).toBe(true);
  await expect(page.getByRole('textbox',{name:'Referencia seleccionada de TC'})).toHaveCount(0);
});
