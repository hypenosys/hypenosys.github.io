/* HYPENOSYS — KANBAN MODULE */

function getActiveKanbanColumns() {
  const ws = window.githubApi.getActiveWorkspace();

  let targetOrgId = ws;
  if (ws === 'personal') {
      if (kanbanFilters.orgs && kanbanFilters.orgs.length === 1) {
          targetOrgId = kanbanFilters.orgs[0];
      } else {
          return KANBAN_COLUMNS; // Normalized agnostic 4 columns
      }
  }

  if (typeof __workspaces__ !== 'undefined' && __workspaces__) {
      const org = __workspaces__.find(w => w.id === targetOrgId);
      if (org && org.kanbanColumns && Array.isArray(org.kanbanColumns) && org.kanbanColumns.length > 0) {
          return org.kanbanColumns;
      }
  }

  return KANBAN_COLUMNS; // Default fallback
}

function renderKanbanBoard() {
  const tasks = getFilteredTasks(currentTasks.filter(t => t.estado !== 'Obsolete'));

  // Update Global Toggle Icon
  const globalToggle = document.getElementById('global-kanban-toggle');
  if (globalToggle) {
    const anyExpanded = tasks.some(t => !isTaskMinimized(t.id));
    const icon = globalToggle.querySelector('i');
    if (icon) {
      icon.className = anyExpanded ? 'fa-solid fa-chevron-up' : 'fa-solid fa-chevron-down';
    }
  }

  const boardEl = document.getElementById('kanban-board');
  const cols = getActiveKanbanColumns();
  if (boardEl) {
      boardEl.className = `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-${cols.length} gap-6`;
      boardEl.innerHTML = cols.map(col => {
          let borderClass = 'border-slate-500';
          if (col.id === 'working') borderClass = 'border-amber-400';
          if (col.id === 'qa') borderClass = 'border-indigo-400';
          if (col.id === 'done') borderClass = 'border-emerald-400';
          return `
            <div id="kanban-col-${col.id}" class="kanban-column flex flex-col gap-4">
                <div class="flex justify-between items-center px-2 py-1 border-l-4 ${borderClass}">
                    <span class="text-xs font-bold uppercase text-slate-400">${col.icon || '📋'} ${col.label}</span>
                    <span class="col-count text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-400">0</span>
                </div>
                <div class="kanban-cards flex-grow space-y-4 custom-scrollbar" style="min-height: 200px;"></div>
            </div>
          `;
      }).join('');
  }

  // Use requestAnimationFrame to batch rendering and keep UI responsive
  requestAnimationFrame(() => {
    for (const col of cols) {
        const colEl = document.getElementById(`kanban-col-${col.id}`);
        if (!colEl) continue;
        const cardsEl = colEl.querySelector('.kanban-cards');
        const countEl = colEl.querySelector('.col-count');

        const colTasks = tasks.filter(t => getTaskColumn(t) === col.id);
        countEl.textContent = colTasks.length;

        // Efficiently render cards in batches if needed, or just standard for smaller sets
        cardsEl.innerHTML = '';

        const fragment = document.createDocumentFragment();
        colTasks.forEach((task, index) => {
            const card = buildTaskCard(task);
            fragment.appendChild(card);
        });
        cardsEl.appendChild(fragment);

        cardsEl.ondragover = (e) => { e.preventDefault(); colEl.classList.add('drag-over'); };
        cardsEl.ondragleave = () => colEl.classList.remove('drag-over');
        cardsEl.ondrop = async (e) => {
          e.preventDefault();
          colEl.classList.remove('drag-over');
          const taskId = e.dataTransfer.getData('text/plain');
          await handleCardDrop(taskId, col.id);
        };
    }
  });
}

function getTaskColumn(task) {
  const cols = getActiveKanbanColumns();
  const estado = task.estado === '?' ? 'In Review' : task.estado;

  for (const col of cols) {
    if (col.states && col.states.includes(estado)) {
      return col.id;
    }
  }

  return cols[0] ? cols[0].id : 'backlog';
}

function buildTaskCard(task) {
  const isExpanded = window.kanbanUI && window.kanbanUI.expandedCards.has(String(task.id));
  const cardHtml = window.kanbanUI ? window.kanbanUI.renderCard(task, isExpanded) : '';

  if (!cardHtml) {
    console.error(`[KANBAN] Failed to render card HTML for task #${task.id}. window.kanbanUI available: ${!!window.kanbanUI}`);
    return document.createElement('div');
  }

  const card = document.createElement('div');
  card.innerHTML = cardHtml;
  const cardEl = card.firstElementChild;

  if (!cardEl) {
    console.error(`[KANBAN] cardEl is null after setting innerHTML for task #${task.id}`);
    return card;
  }

  const dots = getKanbanDots().filter(dot => Array.isArray(task.asignados) && task.asignados.includes(dot.id));
  if (dots.length) {
    const labels = document.createElement('div');
    labels.className = 'flex flex-wrap gap-1 px-2 pb-2';
    labels.setAttribute('aria-label', 'Dots asignados');
    for (const dot of dots) {
      const badge = document.createElement('span');
      badge.className = 'rounded border border-indigo-700 bg-indigo-950 px-2 py-0.5 text-xs text-indigo-200';
      badge.textContent = dot.label + ' · Dot';
      labels.appendChild(badge);
    }
    cardEl.appendChild(labels);
  }

  // An unresolved dependency is a visual and semantic state, not a faded
  // whole-card opacity that makes text and focus indicators inaccessible.
  const done = new Set(['OK', 'DONE', 'COMPLETED', 'FIXED', 'CLOSED', 'RESOLVED']);
  const dependencies = Array.isArray(task.blocked_by) ? task.blocked_by : [];
  const unresolved = dependencies.filter(id => {
    const dependency = currentTasks.find(t => String(t.id) === String(id));
    return !dependency || !done.has(String(dependency.estado || dependency.status || '').trim().toUpperCase());
  });
  const blocked = unresolved.length > 0 || String(task.estado || '').toUpperCase() === 'BLOCKED';
  if (blocked) {
    cardEl.classList.add('hy-task-blocked');
    const reason = document.createElement('p');
    reason.className = 'hy-task-blocked-reason';
    reason.textContent = unresolved.length
      ? '🔒 Bloqueada por tareas pendientes: ' + unresolved.map(id => '#' + id).join(', ')
      : '🔒 Bloqueada: revisa el estado antes de ejecutar';
    reason.id = 'task-block-reason-' + String(task.id).replace(/[^a-zA-Z0-9_-]/g, '');
    cardEl.appendChild(reason);
    cardEl.setAttribute('aria-describedby', reason.id);
    cardEl.dataset.blocked = 'true';
  }

  cardEl.id = `card-${task.id}`;
  cardEl.draggable = true;

  // Re-bind actions using unified touch/click handler
  if (window.kanbanUI && window.kanbanUI.attachEvents) {
      window.kanbanUI.attachEvents(cardEl);
  }

  cardEl.addEventListener('dragstart', e => {
    if (e.target.closest('[data-no-drag="true"]')) {
        e.preventDefault();
        return;
    }
    if (e.target.closest('button, select, input, textarea')) {
        e.preventDefault();
        e.stopPropagation();
        return;
    }
    e.dataTransfer.setData('text/plain', String(task.id));
    cardEl.classList.add('opacity-50');
  });
  cardEl.addEventListener('dragend', () => cardEl.classList.remove('opacity-50'));

  // The trusted TC instance owns authentication and private fields.
  if (location.origin === 'https://dev.hypenosys.com' && task.organizationId === 'the-machine' &&
      task.source?.repository === 'hypenosys/the_machine' && task.source.provider === 'github-issues') {
    const number=task.source.issue_number;
    const suffix=task.source.issue_item_key;
    const key=String(number)+(suffix?':'+suffix:'');
    if (/^[1-9]\d{0,8}(:[A-Za-z0-9-]{1,100})?$/.test(key)) {
      const area=document.createElement('details');
      area.dataset.noDrag='true';
      area.addEventListener('click',e=>e.stopPropagation());
      const label=document.createElement('summary');
      label.textContent='Ficha compartida · TC';
      area.append(label);
      area.addEventListener('toggle',()=>{
        if (!area.open || area.querySelector('iframe')) return;
        const url='https://dev.tc.hypenosys.com/shared-card?key='+encodeURIComponent(key);
        const link=document.createElement('a');
        link.href=url;link.target='_blank';link.rel='noopener noreferrer';
        link.textContent='Abrir en TC ↗';
        const frame=document.createElement('iframe');
        frame.title='Ficha TC '+key;frame.src=url;frame.referrerPolicy='no-referrer';
        frame.style.width='100%';frame.style.height='28rem';
        area.append(link,frame);
      });
      cardEl.append(area);
    }
  }
  return cardEl;
}

function toggleTaskMinimize(taskId) {
  const key = `task_minimized_${String(taskId)}`;
  const current = isTaskMinimized(taskId);
  localStorage.setItem(key, !current);
  renderKanbanBoard();
}

function toggleAllTasks() {
  const tasks = getFilteredTasks(currentTasks.filter(t => t.estado !== 'Obsolete'));
  const anyExpanded = tasks.some(t => !isTaskMinimized(t.id));

  // If any expanded -> minimize all. If all minimized -> expand all.
  const newState = anyExpanded;

  tasks.forEach(t => {
    localStorage.setItem(`task_minimized_${t.id}`, newState);
  });

  renderKanbanBoard();
}

function toggleCardImages(taskId) {
    const key = `task_images_expanded_${taskId}`;
    const current = localStorage.getItem(key) === 'true';
    localStorage.setItem(key, !current);
    renderKanbanBoard();
}

async function handleCardDrop(taskId, targetColumnId) {
  const cols = getActiveKanbanColumns();
  const col = cols.find(c => c.id === targetColumnId);
  if (!col) return;

  const newEstado = col.states.find(s => s !== null && s !== undefined) || 'Pending';

  let resolverHandle = null;
  let testerHandle   = null;

  if (targetColumnId === 'qa') {
    const selection = await promptQAAssignment(taskId);
    if (!selection) return;
    testerHandle = selection.tester;
    resolverHandle = selection.resolver;
  }

  showToast(UI_STRINGS.saving, 'info');
  try {
    await window.githubApi.updateTaskStatus(taskId, newEstado, resolverHandle, testerHandle);
    showToast(UI_STRINGS.taskMoved(taskId, targetColumnId), 'success');
    await refreshDashboardData();
  } catch (err) {
    if (window.isWritePermissionError && window.isWritePermissionError(err) && window.showWritePermissionModal) {
      window.showWritePermissionModal();
    } else {
      showToast(`Error: ${err.message}`, 'error');
    }
  }
}

function promptQAAssignment(taskId) {
  return new Promise((resolve) => {
    const modal = document.getElementById('qa-assignment-modal');
    const testerSelect = document.getElementById('qa-tester-select');
    const resolverSelect = document.getElementById('qa-resolver-select');

    [testerSelect, resolverSelect].forEach(s => {
      s.innerHTML = '<option value="">-- Seleccionar --</option>';
      MEMBERS.forEach(m => {
        const opt = document.createElement('option');
        opt.value = m; opt.textContent = m;
        s.appendChild(opt);
      });
    });

    modal.classList.remove('hidden');
    document.getElementById('qa-confirm-btn').onclick = () => {
      if (!testerSelect.value || !resolverSelect.value) {
        showToast(UI_STRINGS.qaRequired, 'warning');
        return;
      }
      modal.classList.add('hidden');
      resolve({ tester: testerSelect.value, resolver: resolverSelect.value });
    };
    document.getElementById('qa-cancel-btn').onclick = () => {
      modal.classList.add('hidden');
      resolve(null);
    };
  });
}

async function handleQuickStageUpdate(taskId, newStage) {
    showToast(UI_STRINGS.saving, 'info');
    try {
        await window.githubApi.updateTask(taskId, { tema_principal: newStage });
        showToast(`Tarea #${taskId} movida a ${newStage}`, 'success');
        await refreshDashboardData();
    } catch (err) {
        if (window.isWritePermissionError && window.isWritePermissionError(err) && window.showWritePermissionModal) {
            window.showWritePermissionModal();
        } else {
            showToast(`Error: ${err.message}`, 'error');
        }
    }
}

async function handleMoveCard(taskId, direction) {
    const task = currentTasks.find(t => String(t.id) === String(taskId));
    if (!task) return;

    const cols = getActiveKanbanColumns();
    const currentColId = getTaskColumn(task);
    const currentIndex = cols.findIndex(c => c.id === currentColId);
    const nextIndex = currentIndex + direction;

    if (nextIndex < 0 || nextIndex >= cols.length) return;

    const targetCol = cols[nextIndex];
    await handleCardDrop(taskId, targetCol.id);
}

window._openTaskInClaudeWithContext = function(taskId) {
  const task = (typeof currentTasks !== 'undefined' && Array.isArray(currentTasks))
    ? currentTasks.find(t => String(t.id) === String(taskId))
    : null;

  if (!task?.id || !(task.title || task.titulo)) {
    console.warn('[KANBAN] No complete task found for Claude entry:', taskId);
    return;
  }

  // Keep a single canonical Dashboard -> Claude handoff path. If the richer
  // dashboard entry point is already registered, delegate to it so task
  // identity and all metadata are preserved.
  if (typeof window._openTaskInClaude === 'function') {
    window._openTaskInClaude(task);
    return;
  }

  // Defensive fallback for unusual script-load ordering. A fresh task must
  // never inherit a previous Claude/Jules thread or pending prompt.
  localStorage.removeItem('hy_jules_handoff');
  localStorage.removeItem('jules_task_payload');
  localStorage.removeItem('hy_pending_claude_handoff_id');
  localStorage.removeItem('hy_handoff_autolink');
  localStorage.removeItem('hy_neural_pending_prompt');
  localStorage.removeItem('hy_neural_thread');
  localStorage.setItem('hy_neural_task_context', JSON.stringify(task));
  localStorage.setItem('hy_neural_active', 'true');
  localStorage.setItem('hy_neural_new_task_sent', 'true');
  localStorage.setItem('hy_neural_entry_point', 'dashboard-claude');
  window.location.assign('/chat/neural/?from=dashboard');
};
