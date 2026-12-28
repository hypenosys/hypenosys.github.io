/**
 * Módulo de Interfaz de Usuario del Dashboard de Hypenosys
 * Se encarga de coordinar la renderización de todos los componentes visuales.
 */

/**
 * Renderiza el dashboard completo invocando de forma segura cada subcomponente.
 * Utiliza ErrorBoundary para aislar fallos en componentes individuales.
 */
function renderDashboard() {
  const eb = window.ErrorBoundary;

  eb.safeInvoke('header-status-slot', 'Workspace Selector', renderWorkspaceSelector);
  eb.safeInvoke('local-kanban-actions', 'Local Actions', renderLocalWorkspaceActions);
  eb.safeInvoke('member-filters', 'Member Toggles', renderMemberToggles);
  eb.safeInvoke('member-filters-toggle', 'Member Filters Toggle', initMemberFiltersToggle);
  eb.safeInvoke('kanban-filter-bar', 'Kanban Filters', renderKanbanFilters);
  eb.safeInvoke('jules-dashboard-sessions', 'Jules Badges', updateJulesBadges);
  eb.safeInvoke('jules-dashboard-sessions', 'Jules Sessions', renderJulesSessions);
  eb.safeInvoke('stat-total-tasks', 'Stats Summary', renderStatsSummary);
  eb.safeInvoke('kanban-board', 'Kanban Board', renderKanbanBoard);
  eb.safeInvoke('group-stats-section', 'Group Stats', renderGroupStats);
  eb.safeInvoke('group-burnout-index', 'Burnout Gauge', renderBurnoutGauge);
  eb.safeInvoke('group-velocity-chart', 'Budget Chart', renderBudgetChart);
  eb.safeInvoke('hof-current-winners', 'Hall of Fame', renderHallOfFame);
  eb.safeInvoke('current-milestone-label', 'Milestone Progress', renderMilestoneProgress);
  eb.safeInvoke('team-profiles-grid', 'Team Profiles', renderTeamProfiles);
  eb.safeInvoke('archived-tasks-grid', 'Task Archive', renderTaskArchive);

  // Parte 2 — Pipeline de Producción
  eb.safeInvoke('critical-path-panel', 'Critical Path Alerts', renderCriticalPathAlerts);
  eb.safeInvoke('pipeline-swimlanes', 'Pipeline Swimlanes', renderPipelineSwimlanes);
  eb.safeInvoke('milestone-burndown-chart', 'Milestone Burndown Chart', renderMilestoneBurndownChart);
  eb.safeInvoke('dependency-graph-container', 'Dependency Graph', renderDependencyGraph);
  eb.safeInvoke('velocity-tracker-chart', 'Velocity Tracker Chart', renderVelocityTrackerChart);
}

/**
 * Renderiza el resumen de estadísticas globales (total, completadas, ratio).
 */
function renderStatsSummary() {
  const tasks = getFilteredTasks(currentTasks);
  const activeTasksCount = tasks.filter(t => !['OK', 'Closed', 'Obsolete'].includes(t.estado)).length;
  const completedTasksCount = tasks.filter(t => ['OK', 'Closed'].includes(t.estado)).length;

  document.getElementById('stat-total-tasks').textContent = activeTasksCount;
  document.getElementById('stat-ok-tasks').textContent    = completedTasksCount;

  const ratio = window.githubApi.computeFixedFoundRatio(tasks);
  document.getElementById('stat-fixed-ratio').textContent = `${(ratio * 100).toFixed(2)}%`;
}

/**
 * Global member pagination state
 */
window._memberPaginationState = {
  currentPage: 0,
  totalPages: 1,
  pages: []
};

/**
 * Calcula dinámicamente las páginas de miembros basadas en la suma real de anchos
 * de cada píldora y el ancho disponible en el contenedor #member-filters.
 */
function computeMemberPagination(containerWidth, todosWidth, memberItems) {
  const gap = 6; // Same measured spacing as the member bar CSS.
  const arrowWidth = 44; // Actual touch target, including padding.
  const availableWidth = containerWidth - todosWidth - gap;

  if (availableWidth <= 0 || memberItems.length === 0) {
    return { isOverflow: false, pages: [memberItems] };
  }

  // 1. Probar si todos los miembros caben sin necesidad de paginación
  let totalWidthNoNav = 0;
  for (let i = 0; i < memberItems.length; i++) {
    totalWidthNoNav += memberItems[i].width + (i > 0 ? gap : 0);
  }

  if (totalWidthNoNav <= availableWidth) {
    return { isOverflow: false, pages: [memberItems] };
  }

  // 2. Hay overflow: Se requiere paginación por bloques
  const pages = [];
  let currentIndex = 0;

  while (currentIndex < memberItems.length) {
    const isFirstPage = (pages.length === 0);

    // Calcular cuántos elementos faltan por empaquetar
    const remainingItems = memberItems.slice(currentIndex);
    let remainingWidth = 0;
    for (let i = 0; i < remainingItems.length; i++) {
      remainingWidth += remainingItems[i].width + (i > 0 ? gap : 0);
    }

    // Si los elementos restantes caben en lo que queda con solo la flecha izquierda '<'
    const leftArrowSpace = arrowWidth + gap;
    if (!isFirstPage && remainingWidth <= (availableWidth - leftArrowSpace)) {
      pages.push(remainingItems);
      break;
    }

    // De lo contrario, se necesita espacio para flechas:
    // Primera página: solo flecha '>' a la derecha
    // Páginas intermedias: flechas '<' y '>'
    const arrowSpace = isFirstPage ? (arrowWidth + gap) : ((arrowWidth * 2) + (gap * 2));
    const maxPageWidth = Math.max(availableWidth - arrowSpace, 40);

    let pageItems = [];
    let currentWidth = 0;

    while (currentIndex < memberItems.length) {
      const item = memberItems[currentIndex];
      const itemWidthWithGap = item.width + (pageItems.length > 0 ? gap : 0);

      if (pageItems.length > 0 && (currentWidth + itemWidthWithGap > maxPageWidth)) {
        break; // La píldora actual no cabe en la página actual
      }

      pageItems.push(item);
      currentWidth += itemWidthWithGap;
      currentIndex++;
    }

    // Garantizar que al menos un elemento entra por página para evitar bucles infinitos
    if (pageItems.length === 0 && currentIndex < memberItems.length) {
      pageItems.push(memberItems[currentIndex]);
      currentIndex++;
    }

    pages.push(pageItems);
  }

  return { isOverflow: true, pages };
}

/**
 * Renderiza los selectores de filtrado por miembro del equipo.
 */
function renderMemberToggles() {
  const container = document.getElementById('member-filters');
  if (!container) return;

  const baseClasses = "font-bold rounded-md transition-all whitespace-nowrap flex items-center justify-center min-h-[44px]";
  const mobileClasses = "px-3 py-2 text-xs";
  const desktopClasses = "lg:px-3.5 lg:py-2 lg:text-sm";

  // Crear elementos en un fragmento o contenedor de medición invisible si es necesario
  const renderedUsernames = new Set();
  const membersList = [];

  for (const member of MEMBERS) {
    const handle = Object.keys(MEMBER_MAPPING).find(key => MEMBER_MAPPING[key] === member) || member.toLowerCase();
    if (renderedUsernames.has(handle)) continue;
    renderedUsernames.add(handle);
    membersList.push({ member: handle === 'mirabbitosr1' ? '🐇 ' + member : member, handle, filterValue: member });
  }
  for (const dot of getQuickKanbanDots()) {
    membersList.push({ member: '🤖' + dot.label, handle: dot.id, filterValue: dot.id, isDot: true, quickRole: dot.quickRole });
  }

  // Render temporal para medir anchos reales en el DOM
  container.innerHTML = '';

  const allBtn = document.createElement('button');
  allBtn.textContent = '👥 Todos';
  allBtn.type = 'button';
  allBtn.setAttribute('aria-pressed', String(activeFilter === null && activeStageFilter === null));
  allBtn.className = (activeFilter === null && activeStageFilter === null)
    ? `${baseClasses} ${mobileClasses} ${desktopClasses} bg-emerald-500 text-slate-950`
    : `${baseClasses} ${mobileClasses} ${desktopClasses} text-slate-400 hover:text-white hover:bg-slate-800`;
  container.appendChild(allBtn);

  const todosWidth = allBtn.getBoundingClientRect().width || 78;

  const measuredMembers = [];
  for (const item of membersList) {
    const btn = document.createElement('button');
    btn.textContent = item.member;
    btn.className = `${baseClasses} ${mobileClasses} ${desktopClasses}`;
    container.appendChild(btn);
    const width = btn.getBoundingClientRect().width || 60;
    measuredMembers.push({ ...item, width });
  }

  // Measure the actual inner width, not an assumed mobile padding.
  const availableContainerWidth = container.clientWidth || 350;

  const result = computeMemberPagination(availableContainerWidth, todosWidth, measuredMembers);

  window._memberPaginationState.pages = result.pages;
  window._memberPaginationState.totalPages = result.pages.length;
  if (window._memberPaginationState.currentPage >= result.pages.length) {
    window._memberPaginationState.currentPage = 0;
  }

  console.log(`[MEMBER-PAGINATION] AvailableWidth: ${availableContainerWidth}px, TodosWidth: ${todosWidth}px, Overflow: ${result.isOverflow}, TotalPages: ${result.pages.length}`);
  result.pages.forEach((page, idx) => {
    console.log(`  Page ${idx + 1}/${result.pages.length}:`, page.map(p => `${p.member} (${Math.round(p.width)}px)`).join(', '));
  });

  // Renderizado definitivo Fase 3:
  // 1. Botón "Todos" fijo a la izquierda
  allBtn.addEventListener('click', () => {
    activeFilter = null;
    activeStageFilter = null;
    renderDashboard();
  });

  container.innerHTML = '';
  container.appendChild(allBtn);

  const currentPageIndex = window._memberPaginationState.currentPage;
  const totalPages = window._memberPaginationState.totalPages;
  const isOverflow = result.isOverflow;

  // 2. Botón de flecha izquierda '<' (solo si isOverflow && currentPageIndex > 0)
  if (isOverflow && currentPageIndex > 0) {
    const prevBtn = document.createElement('button');
    prevBtn.innerHTML = '‹';
    prevBtn.title = 'Página anterior';
    prevBtn.type = 'button';
    prevBtn.setAttribute('aria-label','Página anterior de colaboradores');
    prevBtn.className = `${baseClasses} ${mobileClasses} ${desktopClasses} bg-slate-800 text-indigo-400 hover:bg-indigo-600 hover:text-white font-black text-sm member-filter-page`;
    prevBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      window._memberPaginationState.currentPage--;
      renderMemberToggles();
    });
    container.appendChild(prevBtn);
  }

  // 3. Píldoras de integrantes de la página actual
  const currentItems = window._memberPaginationState.pages[currentPageIndex] || [];
  for (const item of currentItems) {
    const btn = document.createElement('button');
    btn.textContent = item.member;
    btn.type = 'button';
    const selected = activeFilter === item.filterValue;
    btn.setAttribute('aria-pressed', String(selected));
    btn.className = selected
      ? `${baseClasses} ${mobileClasses} ${desktopClasses} bg-emerald-500 text-slate-950`
      : `${baseClasses} ${mobileClasses} ${desktopClasses} text-slate-400 hover:text-white hover:bg-slate-800`;

    if (item.isDot && item.quickRole) btn.setAttribute('aria-description', item.quickRole);
    if (window.matchMedia('(hover: hover)').matches) {
      const isExternal = ['silmaril464', 'lachicadelaboina', 'spongebob3bray'].includes(item.handle);
      btn.title = item.isDot ? (item.quickRole || 'Dot · solo tareas asignadas') : `${item.handle} — ${isExternal ? 'colaborador externo' : 'miembro del equipo'}`;
    }

    btn.addEventListener('click', () => {
      activeFilter = selected ? null : item.filterValue;
      renderDashboard();
    });
    container.appendChild(btn);
  }

  // 4. Botón de flecha derecha '>' (solo si isOverflow && currentPageIndex < totalPages - 1)
  if (isOverflow && currentPageIndex < totalPages - 1) {
    const nextBtn = document.createElement('button');
    nextBtn.innerHTML = '›';
    nextBtn.title = 'Página siguiente';
    nextBtn.type = 'button';
    nextBtn.setAttribute('aria-label','Página siguiente de colaboradores');
    nextBtn.className = `${baseClasses} ${mobileClasses} ${desktopClasses} bg-slate-800 text-indigo-400 hover:bg-indigo-600 hover:text-white font-black text-sm member-filter-page`;
    nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      window._memberPaginationState.currentPage++;
      renderMemberToggles();
    });
    container.appendChild(nextBtn);
  }

  // Registrar listener de resize para recalcular paginación dinámicamente si cambia la ventana
  if (!window._memberResizeListenerAttached) {
    window.addEventListener('resize', () => {
      if (window._memberResizeTimeout) clearTimeout(window._memberResizeTimeout);
      window._memberResizeTimeout = setTimeout(() => {
        renderMemberToggles();
      }, 150);
    });
    window._memberResizeListenerAttached = true;
  }
}

/**
 * Inicializa y gestiona el colapso del menú de colaboradores utilizando localStorage.
 */
function initMemberFiltersToggle() {
  const toggleBtns = document.querySelectorAll('.member-filters-toggle-btn');
  const filtersContainer = document.getElementById('member-filters');
  const bar = document.getElementById('member-filters-bar');
  const icons = document.querySelectorAll('.member-filters-toggle-icon');

  if (toggleBtns.length === 0 || !filtersContainer) return;

  // Unhide all toggle buttons specifically for the dashboard since they are injected into the global header.
  toggleBtns.forEach(btn => {
    btn.style.display = 'flex';
  });

  const headerLayerOpen = () => window.matchMedia('(max-width: 1023px)').matches &&
      (document.getElementById('gh-nav-content')?.classList.contains('open') ||
       document.getElementById('gh-mobile-account-menu')?.hidden === false);
  const savedCollapsed = () => localStorage.getItem('member_filters_collapsed') === 'true';
  const updateUI = () => {
    const collapsed = savedCollapsed() || headerLayerOpen();
    if (bar) { bar.inert = !!collapsed; bar.setAttribute('aria-hidden', String(!!collapsed)); }
    toggleBtns.forEach(btn => {
      btn.setAttribute('aria-expanded', String(!collapsed));
      btn.setAttribute('aria-label', collapsed ? 'Mostrar filtros de colaboradores' : 'Ocultar filtros de colaboradores');
    });
    if (collapsed) {
      filtersContainer.classList.add('collapsed');
      if (bar) bar.classList.add('collapsed');
      icons.forEach(icon => {
        icon.classList.replace('fa-chevron-up', 'fa-chevron-down');
      });
    } else {
      filtersContainer.classList.remove('collapsed');
      if (bar) bar.classList.remove('collapsed');
      icons.forEach(icon => {
        icon.classList.replace('fa-chevron-down', 'fa-chevron-up');
      });
    }
  };

  // Cargar estado inicial (por defecto expandido, es decir, collapsed = false)
  updateUI();
  if (!window._memberHeaderLayerListener) {
    document.addEventListener('dashboard:header-layer-change', updateUI);
    window._memberHeaderLayerListener = true;
  }

  // Evitar añadir múltiples listeners de evento si renderDashboard se vuelve a llamar.
  toggleBtns.forEach(btn => {
    if (btn.dataset.listenerInitialized) {
      return;
    }
    btn.dataset.listenerInitialized = "true";

    btn.addEventListener('click', () => {
      const openingFromLayer = headerLayerOpen();
      const nextCollapsed = openingFromLayer ? false : !savedCollapsed();
      localStorage.setItem('member_filters_collapsed', String(nextCollapsed));
      if (openingFromLayer) document.dispatchEvent(new CustomEvent('dashboard:close-header-layers'));
      updateUI();
      if (!nextCollapsed) renderMemberToggles();
    });
  });
}

/**
 * Renderiza la sección Hall of Fame con los ganadores del milestone actual.
 */
function renderHallOfFame() {
  const container = document.getElementById('hof-current-winners');
  if (!container) return;

  const hof = currentStats?.hall_of_fame || {};
  const currentMilestone = hof.current_milestone || {};
  const winners = currentMilestone.winners || {};

  container.innerHTML = '';

  const CATEGORIES = [
      { id: 'mvp',           label: 'Milestone MVP', icon: '🏆', color: 'text-amber-400',  metric: 'pts' },
      { id: 'bug_slayer',    label: 'Bug Slayer',    icon: '🐛', color: 'text-red-400',    metric: 'bugs' },
      { id: 'unblocker',     label: 'Unblocker',     icon: '🔗', color: 'text-indigo-400', metric: 'tasks' },
      { id: 'velocity_king', label: 'Velocity King', icon: '⚡', color: 'text-amber-400',  metric: 'sp/d' },
      { id: 'researcher',    label: 'Researcher',    icon: '🧪', color: 'text-purple-400', metric: 'tasks' },
      { id: 'art_lead',      label: 'Art Lead',      icon: '🎨', color: 'text-emerald-400',metric: 'tasks' },
      { id: 'collaborator',  label: 'Collaborator',  icon: '💬', color: 'text-blue-400',   metric: 'comms' }
  ];

  CATEGORIES.forEach(cat => {
      const winner = winners[cat.id];
      const card = document.createElement('div');

      if (winner) {
          const memberStats = (currentStats.members || {})[winner.handle] || {};
          const distinctiveBadge = getDistinctiveBadge(memberStats);

          card.className = 'bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col items-center text-center group hover:border-indigo-500/50 transition-all cursor-pointer';
          card.onclick = (event) => {
              if (event) event.stopPropagation();
              openDeepDiveModal(winner.name);
          };

          card.innerHTML = `
              <div class="text-2xl mb-2">${cat.icon}</div>
              <div class="text-[9px] font-black ${cat.color} uppercase tracking-tighter mb-1">${cat.label}</div>
              <img src="https://github.com/${winner.handle}.png" class="w-12 h-12 rounded-full border-2 border-slate-800 mb-2 group-hover:scale-110 transition-transform shadow-lg">
              <div class="text-xs font-bold text-white mb-1 truncate w-full">${winner.name}</div>
              ${distinctiveBadge ? `<div class="text-[8px] font-black text-indigo-400 uppercase tracking-widest mb-1 italic opacity-80">${distinctiveBadge.label}</div>` : ''}
              <div class="text-[10px] font-mono text-slate-500">${winner.value.toFixed(1)} ${cat.metric}</div>
          `;
      } else {
          card.className = 'bg-slate-900/50 border border-slate-800 border-dashed rounded-2xl p-4 flex flex-col items-center text-center opacity-50 grayscale';
          card.innerHTML = `
              <div class="text-2xl mb-2 opacity-30">${cat.icon}</div>
              <div class="text-[9px] font-black text-slate-600 uppercase tracking-tighter mb-1">${cat.label}</div>
              <div class="w-12 h-12 rounded-full border-2 border-slate-800 bg-slate-800 flex items-center justify-center mb-2">
                  <i class="fa-solid fa-user-secret text-slate-700"></i>
              </div>
              <div class="text-[10px] font-bold text-slate-600 italic leading-tight">Sin datos aún para este milestone</div>
          `;
      }
      container.appendChild(card);
  });
}

/**
 * Renderiza el progreso del milestone actual.
 */
function renderMilestoneProgress() {
  if (!currentBudget) return;
  const milId = currentBudget.burnout?.current_milestone || 'M1';
  const mil = (currentBudget.burnout?.milestones || []).find(m => m.id === milId);
  if (!mil) return;

  const tasks = currentTasks.filter(t => t.milestone === milId);
  const total = tasks.length;
  const ok = tasks.filter(t => t.estado === 'OK').length;
  const pct = total > 0 ? (ok / total) * 100 : 0;

  document.getElementById('current-milestone-label').textContent = milId;
  document.getElementById('milestone-progress-bar').style.width = `${pct}%`;
  document.getElementById('milestone-pct-label').textContent = `${pct.toFixed(0)}% completado`;
  document.getElementById('milestone-start').textContent = mil.date_start;
  document.getElementById('milestone-end').textContent = mil.date_end;
}

/**
 * Genera alertas automáticas basadas en la "ruta crítica" (tareas críticas pendientes, fechas superadas, etc.).
 */
function renderCriticalPathAlerts() {
  const panel = document.getElementById('critical-path-panel');
  if (!panel) return;
  panel.innerHTML = '';

  const isCollapsed = localStorage.getItem('alerts_panel_collapsed') === 'true';
  const alerts = [];
  const today = new Date().toISOString().split('T')[0];

  // Las alertas críticas se calculan sobre TODAS las tareas, independientemente de filtros.
  const tasksToAnalyze = currentTasks;

  tasksToAnalyze.forEach(t => {
    if (t.estado === 'Obsolete' || t.estado === 'OK' || t.estado === 'Closed') return;

    const estado = t.estado === '?' ? 'In Review' : (t.estado || 'Pending');

    if (t.prioridad === 'Critical' && ['Pending', 'ToDo', 'Working'].includes(estado)) {
      alerts.push({ type: 'error', msg: `TAREA CRÍTICA PENDIENTE: #${t.id} - ${t.descripcion}`, taskId: t.id });
    }
    if (t.limite && t.limite < today) {
      alerts.push({ type: 'warning', msg: `FECHA LÍMITE SUPERADA: #${t.id} - ${t.descripcion}`, taskId: t.id });
    }
    if (estado === 'Working' && (!t.asignados || t.asignados.length === 0)) {
      alerts.push({ type: 'info', msg: `TAREA EN PROGRESO SIN ASIGNAR: #${t.id} - ${t.descripcion}`, taskId: t.id });
    }
    if (estado === 'KO') {
        alerts.push({ type: 'error', msg: `TAREA EN ESTADO KO: #${t.id} - ${t.descripcion}`, taskId: t.id });
    }
  });

  const burnoutIndex = window.githubApi.computeBurnoutIndex(
    currentTasks,
    currentBudget?.burnout?.current_milestone || 'M1',
    currentBudget?.burnout?.milestones?.find(m => m.id === (currentBudget?.burnout?.current_milestone || 'M1'))?.date_start,
    currentBudget?.burnout?.milestones?.find(m => m.id === (currentBudget?.burnout?.current_milestone || 'M1'))?.date_end
  );

  if (burnoutIndex > 0.7) {
    alerts.push({ type: 'error', msg: `⚠ ALTA PRESIÓN: El Stress Index es del ${(burnoutIndex * 100).toFixed(1)}%. Se recomienda revisar la carga de trabajo.`, taskId: null });
  }

  if (alerts.length > 0) {
    panel.classList.remove('hidden');

    if (isCollapsed) {
        const bar = document.createElement('div');
        bar.className = 'bg-slate-900 border border-slate-800 rounded-xl p-2 flex items-center justify-between cursor-pointer hover:bg-slate-800 transition-all';
        bar.onclick = (event) => {
            if (event) event.stopPropagation();
            toggleAlertsPanel();
        };
        bar.innerHTML = `
            <div class="flex items-center gap-3">
                <span class="bg-red-500 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full pulse-emerald">${alerts.length}</span>
                <span class="text-xs font-bold text-slate-400 uppercase tracking-widest">Alertas de Ruta Crítica activas</span>
            </div>
            <i class="fa-solid fa-chevron-down text-slate-600 mr-2"></i>
        `;
        panel.appendChild(bar);
    } else {
        const header = document.createElement('div');
        header.className = 'flex justify-between items-center mb-2 px-2';
        header.innerHTML = `
            <span class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Panel de Alertas Críticas</span>
            <button onclick="toggleAlertsPanel()" class="text-slate-500 hover:text-white transition-colors text-xs flex items-center gap-1">
                <i class="fa-solid fa-chevron-up"></i> Colapsar
            </button>
        `;
        panel.appendChild(header);

        alerts.forEach(a => {
          const div = document.createElement('div');
          const colors = { error: 'bg-red-900/30 border-red-500 text-red-200', warning: 'bg-amber-900/30 border-amber-500 text-amber-200', info: 'bg-indigo-900/30 border-indigo-500 text-indigo-200' };
          div.className = `p-4 rounded-xl border-l-4 flex justify-between items-center ${colors[a.type]}`;
          div.innerHTML = `
            <span class="text-sm font-bold flex items-center gap-2">
              <i class="fa-solid ${a.type === 'error' ? 'fa-circle-exclamation' : a.type === 'warning' ? 'fa-triangle-exclamation' : 'fa-circle-info'}"></i>
              ${a.msg}
            </span>
            ${a.taskId ? `<button onclick="scrollToTask('${String(a.taskId)}')" class="px-3 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-bold transition-all uppercase">Ver Tarea</button>` : ''}
          `;
          panel.appendChild(div);
        });
    }
  } else {
    panel.classList.add('hidden');
  }
}

/**
 * Alterna el estado colapsado/expandido del panel de alertas.
 */
function toggleAlertsPanel() {
    const current = localStorage.getItem('alerts_panel_collapsed') === 'true';
    localStorage.setItem('alerts_panel_collapsed', !current);
    renderCriticalPathAlerts();
}

/**
 * Desplaza la vista hasta una tarea específica y la resalta temporalmente.
 * Garantiza que la tarea esté visible eliminando filtros y expandiendo la tarjeta.
 * @param {string|number} id ID de la tarea.
 */
function scrollToTask(id) {
  // 1. Limpiar filtros globales para asegurar que la tarea se renderice
  activeFilter = null;
  activeStageFilter = null;
  kanbanFilters = {
    tags: [],
    members: [],
    agents: [],
    repos: [],
    states: [],
    milestones: [],
    themes: [],
    priorities: [],
    sections: []
  };

  // 2. Forzar expansión de la tarea
  localStorage.setItem(`task_minimized_${String(id)}`, 'false');

  // 3. Re-renderizar el dashboard
  renderDashboard();

  // 4. Esperar al siguiente frame para asegurar que el DOM esté listo
  requestAnimationFrame(() => {
    setTimeout(() => {
      const card = document.getElementById(`card-${id}`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card.classList.add('ring-4', 'ring-emerald-500', 'ring-offset-4', 'ring-offset-slate-950');
        setTimeout(() => {
          card.classList.remove('ring-4', 'ring-emerald-500', 'ring-offset-4', 'ring-offset-slate-950');
        }, 3000);
      } else {
        console.warn(`[DASHBOARD] No se pudo encontrar la tarjeta card-${id} tras re-renderizar.`);
      }
    }, 100);
  });
}

/**
 * Renderiza el listado de tareas archivadas (en el Cementerio).
 */
function renderTaskArchive() {
    const grid = document.getElementById('archived-tasks-grid');
    const countEl = document.getElementById('archive-count');
    if (!grid || !countEl) return;

    countEl.textContent = `${archivedTasks.length} Tareas`;
    grid.innerHTML = '';

    archivedTasks.sort((a, b) => b.id - a.id).forEach(task => {
        const card = document.createElement('div');
        card.className = 'bg-slate-950/50 p-4 rounded-xl border border-slate-800 flex flex-col gap-2 group hover:border-slate-700 transition-all';

        const estado = task.estado === '?' ? 'In Review' : (task.estado || 'Pending');
        const stateInfo = STATE_CONFIG[estado] || { color: 'bg-slate-700', label: estado };

        card.innerHTML = `
            <div class="flex justify-between items-start">
                <div class="flex items-center gap-2">
                    <span class="text-[9px] font-mono text-slate-600">#${task.id}</span>
                    <span class="text-[8px] font-bold px-1.5 py-0.5 rounded ${stateInfo.color} opacity-60">${stateInfo.label}</span>
                </div>
                <button onclick="handleRestoreTask('${task.id}')" class="action-btn text-emerald-500 hover:text-emerald-400 font-bold" title="Resucitar Tarea">
                    <i class="fa-solid fa-hand-holding-heart"></i> <span class="text-[8px] ml-1">RESUCITAR</span>
                </button>
            </div>
            <p class="text-xs text-slate-300 font-bold truncate">${task.title || task.descripcion}</p>
            <p class="text-[10px] text-slate-500 line-clamp-1">${task.title ? task.descripcion : ''}</p>
            <div class="flex justify-between items-center mt-2 border-t border-slate-800 pt-2">
                <span class="text-[8px] text-slate-600 font-mono">${task.fecha}</span>
                <span class="text-[8px] text-slate-600 font-bold uppercase">${task.tema_principal}</span>
            </div>
        `;
        grid.appendChild(card);
    });
}

/**
 * Alterna el colapso de la sección de archivo.
 */
function toggleArchiveCollapse() {
    const content = document.getElementById('archive-content');
    const chevron = document.getElementById('archive-chevron');
    const section = document.getElementById('task-archive-section');

    const isHidden = content.classList.contains('hidden');
    if (isHidden) {
        content.classList.remove('hidden');
        chevron.classList.replace('fa-chevron-down', 'fa-chevron-up');
        section.classList.remove('opacity-60');
        section.classList.add('opacity-100');
    } else {
        content.classList.add('hidden');
        chevron.classList.replace('fa-chevron-up', 'fa-chevron-down');
        section.classList.add('opacity-60');
    }
}

/**
 * Renderiza las sesiones activas de Jules en el dashboard.
 */
function renderJulesSessions() {
    const container = document.getElementById('jules-dashboard-sessions');
    if (!container) return;

    const cachedSessions = JSON.parse(localStorage.getItem('jules_sessions_cache') || '[]');
    const archivedIds = new Set(JSON.parse(localStorage.getItem('jules_archived_ids') || '[]'));
    const cemeteryIds = new Set(JSON.parse(localStorage.getItem('jules_cemetery_ids') || '[]'));

    const sessions = cachedSessions.filter(s => {
        const id = s.name.split('/').pop();
        return !archivedIds.has(id) && !cemeteryIds.has(id);
    });

    if (sessions.length === 0) {
        container.innerHTML = '<div class="col-span-full text-center py-8 opacity-40 italic text-sm">No hay sesiones activas.</div>';
        return;
    }

    container.innerHTML = sessions.map(s => {
        const id = s.name.split('/').pop();
        const state = s.state || 'QUEUED';
        const title = s.title || (s.prompt.length > 40 ? s.prompt.substring(0, 37) + '...' : s.prompt);

        const stateColors = {
            'COMPLETED': 'text-emerald-400 border-emerald-500/30',
            'FAILED': 'text-red-400 border-red-500/30',
            'IN_PROGRESS': 'text-blue-400 border-blue-500/30',
            'PAUSED': 'text-slate-400 border-slate-500/30',
            'AWAITING_PLAN_APPROVAL': 'text-amber-400 border-amber-500/30'
        };

        return `
            <div class="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col gap-3 group hover:border-indigo-500/50 transition-all">
                <div class="flex justify-between items-start">
                    <span class="text-[9px] font-mono text-slate-600">#${id}</span>
                    <div class="flex gap-1">
                        <button onclick="event.stopPropagation(); handleDashboardJulesArchive('${id}')" class="action-btn action-btn--secondary text-slate-500 hover:text-emerald-400" title="Archivar">
                            <i class="fa-solid fa-box-archive text-xs"></i>
                        </button>
                        <button onclick="event.stopPropagation(); handleDashboardJulesCemetery('${id}')" class="action-btn action-btn--secondary text-slate-500 hover:text-red-400" title="Al Cementerio">
                            <i class="fa-solid fa-tombstone text-xs"></i>
                        </button>
                    </div>
                </div>
                <h4 class="text-xs font-bold text-slate-200 line-clamp-2 h-8">${title}</h4>
                <div class="flex justify-between items-center mt-2 border-t border-slate-800 pt-2">
                    <span class="text-[9px] font-bold uppercase tracking-tighter ${stateColors[state] || 'text-slate-500'}">
                        ${state.replace(/_/g, ' ')}
                    </span>
                    <a href="/jules-panel/" class="text-[9px] font-bold text-indigo-400 hover:underline">CONTROL →</a>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Actualiza los badges de estado de Jules en las tarjetas Kanban activas.
 */
function updateJulesBadges() {
    const cachedSessions = JSON.parse(localStorage.getItem('jules_sessions_cache') || '[]');
    currentTasks.forEach(t => {
        if (t.jules_session_id) {
            const el = document.getElementById(`jules-status-${String(t.id)}`);
            if (el) {
                const session = cachedSessions.find(s => s.name.endsWith(t.jules_session_id));
                el.textContent = session ? session.state.replace(/_/g, ' ') : 'Desconocido';
                if (session && ['PLANNING', 'IN_PROGRESS'].includes(session.state)) {
                    el.classList.add('animate-pulse');
                }
            }
        }
    });
}

/**
 * Renderiza el estado y avatar del usuario en el encabezado.
 * @param {Object} user Información del usuario autenticado.
 */
function renderUserStatus(user) {
  if (!user) return;

  const desktop = document.getElementById('user-status');
  const mobile = document.getElementById('user-status-mobile');
  const avatarHtml = window.HypenosysUI.renderAvatar(user);

  const dropdownHtml = (idSuffix) => `
    <div class="relative inline-block text-left" id="user-dropdown-container-${idSuffix}">
      <button type="button" class="flex items-center gap-3 focus:outline-none" id="user-menu-button-${idSuffix}">
        <span class="text-xs font-bold text-slate-400 hidden xl:inline">${user.login}</span>
        <div class="relative">
          ${avatarHtml}
          <span class="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-slate-900 rounded-full"></span>
        </div>
      </button>

      <div id="user-menu-${idSuffix}" class="hidden absolute right-0 z-50 mt-2 w-48 origin-top-right rounded-xl bg-slate-900 border border-slate-800 shadow-2xl ring-1 ring-black ring-opacity-5 focus:outline-none overflow-hidden" role="menu" aria-orientation="vertical" aria-labelledby="user-menu-button-${idSuffix}" tabindex="-1">
        <div class="py-1" role="none">
          <button onclick="if(window.profileEditor) window.profileEditor.openModal(); else if(window.authManager) window.authManager.showProfileModal();" class="flex items-center w-full px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors" role="menuitem">
            <i class="fas fa-user fa-sm fa-fw mr-3 text-indigo-400"></i> Mi Perfil
          </button>
          <button onclick="window.authManager.showApiConfigModal()" class="flex items-center w-full px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors" role="menuitem">
            <i class="fas fa-key fa-sm fa-fw mr-3 text-indigo-400"></i> Configuración API
          </button>
          <button onclick="window.authManager.showSettingsModal()" class="flex items-center w-full px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors" role="menuitem">
            <i class="fas fa-cog fa-sm fa-fw mr-3 text-indigo-400"></i> Ajustes Avanzados
          </button>
          <div class="border-t border-slate-800 my-1"></div>
          <button onclick="window.authManager.logout()" class="flex items-center w-full px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-red-400 transition-colors" role="menuitem">
            <i class="fas fa-sign-out-alt fa-sm fa-fw mr-3 text-indigo-400"></i> Cerrar Sesión
          </button>
        </div>
      </div>
    </div>
  `;

  if (desktop) {
    desktop.innerHTML = dropdownHtml('desktop');
    setupDropdownToggle('desktop');
  }

  if (mobile) {
    mobile.innerHTML = dropdownHtml('mobile');
    setupDropdownToggle('mobile');
  }
}

/**
 * Configura el comportamiento del menú desplegable de usuario.
 */
function setupDropdownToggle(idSuffix) {
  const btn = document.getElementById(`user-menu-button-${idSuffix}`);
  const menu = document.getElementById(`user-menu-${idSuffix}`);

  if (!btn || !menu) return;

  btn.onclick = (e) => {
    e.stopPropagation();
    menu.classList.toggle('hidden');
  };

  if (!window._dropdownGlobalListener) {
    document.addEventListener('click', (e) => {
      document.querySelectorAll('[id^="user-menu-"]').forEach(m => {
        const suffix = m.id.replace('user-menu-', '');
        const b = document.getElementById(`user-menu-button-${suffix}`);
        if (b && !b.contains(e.target) && !m.contains(e.target)) {
          m.classList.add('hidden');
        }
      });
    }, { passive: true });
    window._dropdownGlobalListener = true;
  }
}

/**
 * Muestra una notificación toast en pantalla.
 * @param {string} mensaje Texto de la notificación.
 * @param {string} [tipo='info'] Tipo de toast ('success', 'error', 'info', 'warning').
 * @param {number} [duracionMs=4000] Tiempo visible en milisegundos.
 */
function showToast(mensaje, tipo = 'info', duracionMs = 4000) {
  if (window.hypeToast) {
    window.hypeToast(mensaje, tipo, duracionMs);
  } else {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'fixed bottom-4 right-4 flex flex-col gap-2 z-50';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info', warning: 'fa-triangle-exclamation' };
    const colors = { success: 'border-emerald-500 text-emerald-400', error: 'border-red-500 text-red-400', info: 'border-indigo-500 text-indigo-400', warning: 'border-amber-500 text-amber-400' };

    toast.className = `toast bg-slate-900 border-l-4 p-4 rounded-xl shadow-2xl flex items-center gap-3 min-w-[300px] ${colors[tipo]}`;
    toast.innerHTML = `<i class="fa-solid ${icons[tipo]} text-xl"></i> <span class="text-sm font-semibold text-slate-100">${mensaje}</span>`;

    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('toast--visible'));
    setTimeout(() => {
      toast.classList.remove('toast--visible');
      toast.addEventListener('transitionend', () => toast.remove());
    }, duracionMs);
  }
}

/**
 * Inicializa los oyentes de eventos globales para el dashboard.
 */
function setupEventListeners() {
  document.addEventListener('keydown', (e) => {
    const modal = document.getElementById('lightbox-modal');
    if (modal && !modal.classList.contains('hidden')) {
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') navigateLightbox(-1);
        if (e.key === 'ArrowRight') navigateLightbox(1);
    }
  });

  const taskCancel = document.getElementById('task-cancel-btn');
  const taskSave = document.getElementById('task-save-btn');
  const qaCancel = document.getElementById('qa-cancel-btn');
  const assignCancel = document.getElementById('assignment-cancel-btn');

  if (taskCancel) {
      taskCancel.onclick = () => {
          document.getElementById('create-task-modal').classList.add('hidden');
          pendingImages.forEach(img => { if (img.localUrl) URL.revokeObjectURL(img.localUrl); });
          pendingImages = [];
      };
  }
  if (taskSave) taskSave.onclick = handleCreateTask;

  const tagInput = document.getElementById('task-tags-input');
  if (tagInput) {
      tagInput.addEventListener('keypress', (e) => {
          if (e.key === 'Enter') {
              e.preventDefault();
              handleAddTag();
          }
      });
  }

  const acceptanceInput = document.getElementById('task-acceptance-input');
  if (acceptanceInput) {
      const updatePreview = () => {
          const preview = document.getElementById('task-acceptance-preview');
          if (acceptanceInput.value.trim()) {
              preview.classList.remove('hidden');
              preview.innerHTML = marked.parse(acceptanceInput.value);
          } else {
              preview.classList.add('hidden');
          }
      };
      acceptanceInput.addEventListener('input', updatePreview);
      acceptanceInput.addEventListener('change', updatePreview);
  }

  if (qaCancel) qaCancel.onclick = () => document.getElementById('qa-assignment-modal').classList.add('hidden');
  if (assignCancel) assignCancel.onclick = () => document.getElementById('assignment-modal').classList.add('hidden');

  const fileInput = document.getElementById('task-image-input');
  const taskModal = document.getElementById('create-task-modal');
  const imageSection = document.getElementById('task-image-section');

  if (fileInput) {
      fileInput.onchange = (e) => handleImageFiles(e.target.files);
  }

  if (imageSection) {
      imageSection.ondragover = (e) => {
          e.preventDefault();
          imageSection.classList.add('border-emerald-500', 'bg-emerald-500/10');
      };
      imageSection.ondragleave = () => {
          imageSection.classList.remove('border-emerald-500', 'bg-emerald-500/10');
      };
      imageSection.ondrop = (e) => {
          e.preventDefault();
          imageSection.classList.remove('border-emerald-500', 'bg-emerald-500/10');
          handleImageFiles(e.dataTransfer.files);
      };
  }

  if (taskModal) {
      taskModal.onpaste = (e) => {
          const items = (e.clipboardData || e.originalEvent.clipboardData).items;
          for (const item of items) {
              if (item.type.indexOf('image') !== -1) {
                  const file = item.getAsFile();
                  handleImageFiles([file]);
              }
          }
      };
  }

  // Cross-Tab Sync Listener
  try {
    const syncChannel = new BroadcastChannel('hypenosys_neural_sessions_sync');
    syncChannel.onmessage = (event) => {
        if (event.data.type === 'data-updated' || event.data.type === 'sessions-updated') {
            console.log('[DASHBOARD-SYNC] Sync event received:', event.data.type);
            refreshDashboardData();
        }
    };
  } catch(e) {
    console.warn('[DASHBOARD-SYNC] BroadcastChannel failed:', e);
  }
}

/**
 * Alterna la visibilidad del pipeline de producción.
 */
function togglePipelineCollapse() {
  const content = document.getElementById('pipeline-content');
  const chevron = document.getElementById('pipeline-chevron');
  content.classList.toggle('hidden');
  chevron.classList.toggle('fa-chevron-down');
  chevron.classList.toggle('fa-chevron-up');
}

/**
 * Alterna la visibilidad de los filtros avanzados del Kanban.
 */
function countKanbanFilters() {
    return ['tags','members','agents','repos','states','milestones','themes','priorities','sections','orgs']
        .reduce((sum, key) => sum + (kanbanFilters[key]?.length || 0), 0);
}

function syncKanbanFilterPanel() {
    const panel = document.getElementById('kanban-filter-container');
    const toggle = document.getElementById('kanban-filters-toggle');
    const label = document.getElementById('kanban-filters-label');
    const arrow = document.getElementById('kanban-filters-arrow');
    const badge = document.getElementById('active-filters-count');
    if (!panel || !toggle) return;
    const expanded = !panel.hidden;
    const total = countKanbanFilters();
    panel.inert = !expanded;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.classList.toggle('bg-slate-700', expanded);
    if (arrow) arrow.textContent = expanded ? '▲' : '▼';
    if (label) label.textContent = total ? `Filtros · ${total}` : 'Filtros';
    if (badge) badge.classList.toggle('hidden', expanded || !total);
}

function toggleKanbanFilters() {
    const panel = document.getElementById('kanban-filter-container');
    if (!panel) return;
    panel.hidden = !panel.hidden;
    syncKanbanFilterPanel();
    if (panel.hidden) document.getElementById('kanban-filters-toggle')?.focus();
}


/**
 * Alterna la visibilidad de la sección de Operaciones Jules.
 */
function toggleJulesCollapse() {
  const content = document.getElementById('jules-ops-content');
  const chevron = document.getElementById('jules-ops-chevron');
  content.classList.toggle('hidden');
  chevron.classList.toggle('fa-chevron-down');
  chevron.classList.toggle('fa-chevron-up');
}

/**
 * Archiva una sesión de Jules desde el dashboard.
 */
window.handleDashboardJulesArchive = (id) => {
    const archivedIds = JSON.parse(localStorage.getItem('jules_archived_ids') || '[]');
    archivedIds.push(id);
    localStorage.setItem('jules_archived_ids', JSON.stringify(archivedIds));

    const cachedSessions = JSON.parse(localStorage.getItem('jules_sessions_cache') || '[]');
    const session = cachedSessions.find(s => s.name.endsWith(id));
    if (session) {
        const archived = JSON.parse(localStorage.getItem('jules_archived_sessions') || '[]');
        if (!archived.some(s => s.name.endsWith(id))) {
            archived.unshift({ ...session, archivedAt: new Date().toISOString() });
            localStorage.setItem('jules_archived_sessions', JSON.stringify(archived));
        }
    }

    showToast(`Sesión #${id} archivada`, 'success');
    renderDashboard();
};

/**
 * Envía una sesión de Jules al "Cementerio".
 */
window.handleDashboardJulesCemetery = (id) => {
    const cemeteryIds = JSON.parse(localStorage.getItem('jules_cemetery_ids') || '[]');
    cemeteryIds.push(id);
    localStorage.setItem('jules_cemetery_ids', JSON.stringify(cemeteryIds));

    const cachedSessions = JSON.parse(localStorage.getItem('jules_sessions_cache') || '[]');
    const session = cachedSessions.find(s => s.name.endsWith(id));
    if (session) {
        const cemetery = JSON.parse(localStorage.getItem('jules_cemetery_sessions') || '[]');
        if (!cemetery.some(s => s.name.endsWith(id))) {
            cemetery.unshift({ ...session, deletedAt: new Date().toISOString() });
            localStorage.setItem('jules_cemetery_sessions', JSON.stringify(cemetery));
        }
    }

    showToast(`Sesión #${id} movida al cementerio`, 'warning');
    renderDashboard();
};

/**
 * Inicia el proceso de login global a través de GitHub OAuth.
 */
window.handleDashboardLogin = function() {
    if (window.authManager) {
        window.authManager.handleLogin();
    } else {
        const rememberMe = document.getElementById('chk-remember-me-dashboard')?.checked || false;
        sessionStorage.setItem('auth_remember_me', rememberMe);
        const clientId = (window.authManager && window.authManager.clientId) || window.HY_OAUTH_CONFIG.clientId;
        const scope = 'repo';
        window.location.href = `https://github.com/login/oauth/authorize?client_id=${clientId}&scope=${scope}`;
    }
};

/**
 * Renderiza la barra de filtros del Kanban con todas las dimensiones disponibles (Tags, Equipo, Repos, etc.).
 */
// Keep paging/search local to the filter UI, never in task data.
const kanbanFilterView = { group: 'repos', groups: {}, workspace: null };
const KANBAN_FILTER_PAGE_SIZE = 8;

function renderKanbanFilters() {
    const container = document.getElementById('kanban-filter-bar');
    const panel = document.getElementById('kanban-filter-container');
    if (!container || !panel) return;
    const workspace = window.githubApi.getActiveWorkspace();
    if (kanbanFilterView.workspace !== workspace) {
        kanbanFilterView.workspace = workspace;
        kanbanFilterView.group = 'repos';
        kanbanFilterView.groups = {};
    }

    const focusKey = container.contains(document.activeElement) ? document.activeElement.dataset.filterFocus : null;
    const values = {
        tags: new Set(), repos: new Set(), milestones: new Set(), themes: new Set(),
        priorities: new Set(), sections: new Set(), orgs: new Set()
    };
    currentTasks.forEach(task => {
        (task.tags || []).forEach(tag => values.tags.add(tag));
        values.repos.add(task.repository || task.repo || 'Sin asignar');
        values.milestones.add(task.milestone || 'Sin Milestone');
        values.themes.add(task.tema_principal || 'Sin Tema');
        values.priorities.add(task.prioridad || 'Sin Prioridad');
        (task.seccion || 'Sin Sección').split(',').map(s => s.trim()).filter(Boolean).forEach(s => values.sections.add(s));
        values.orgs.add(task.organizationId || 'personal');
    });

    const options = key => [...values[key]].sort().map(value => ({ value, label: value }));
    const groups = [
        { key:'repos', label:'Repos', options:options('repos') },
        { key:'members', label:'Equipo', options:MEMBERS.map(value => ({value, label:value})) },
        { key:'states', label:'Estados', options:['PENDING','WORKING','IN REVIEW','OK','CRITICAL','TODO'].map(value => ({value, label:value, color:STATE_CONFIG[value]?.color})) },
        { key:'agents', label:'Dots', options:getKanbanDots().map(dot => ({value:dot.id, label:dot.label})) },
        { key:'tags', label:'Tags', options:options('tags') },
        { key:'milestones', label:'Milestone', options:options('milestones') },
        { key:'themes', label:'Tema', options:options('themes') },
        { key:'priorities', label:'Prioridad', options:options('priorities') },
        { key:'sections', label:'Sección', options:options('sections') }
    ];
    if (workspace === 'personal' && values.orgs.size) {
        groups.push({key:'orgs',label:'Orgs',options:options('orgs').map(option => ({
            value:option.value, label:option.value === 'personal' ? 'PERSONAL' : option.value.replace(/-/g,' ').toUpperCase()
        }))});
    }
    const availableGroups = groups.filter(group => group.key !== 'agents' || group.options.length);
    if (!availableGroups.some(group => group.key === kanbanFilterView.group)) kanbanFilterView.group = 'repos';

    container.replaceChildren();
    const tools = document.createElement('div');
    tools.className = 'kanban-filter-tools';
    const category = document.createElement('label');
    category.className = 'kanban-filter-category';
    category.textContent = 'Tipo de filtro';
    const selector = document.createElement('select');
    selector.setAttribute('aria-label','Tipo de filtro');
    selector.dataset.filterFocus = 'category';
    for (const group of availableGroups) {
        const option = document.createElement('option');
        option.value = group.key;
        const count = kanbanFilters[group.key]?.length || 0;
        option.textContent = group.label + (count ? ` (${count})` : '');
        selector.appendChild(option);
    }
    selector.value = kanbanFilterView.group;
    category.appendChild(selector);
    tools.appendChild(category);

    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'text-xs font-bold text-slate-300 px-3 py-2 bg-slate-950 rounded-lg border border-slate-700';
    clear.textContent = 'Limpiar todo';
    clear.dataset.filterFocus = 'clear';
    clear.onclick = () => {
        for (const key of ['tags','members','agents','repos','states','milestones','themes','priorities','sections','orgs']) kanbanFilters[key] = [];
        kanbanFilterView.groups = {};
        renderDashboard();
    };
    tools.appendChild(clear);
    container.appendChild(tools);

    for (const group of availableGroups) {
        const state = kanbanFilterView.groups[group.key] ||= {query:'',page:0};
        const row = document.createElement('section');
        row.className = 'kanban-filter-group';
        row.dataset.filterGroup = group.key;
        row.dataset.current = String(group.key === kanbanFilterView.group);
        const title = document.createElement('h3');
        title.className = 'kanban-filter-group-title';
        title.id = 'kanban-filter-title-' + group.key;
        const selected = kanbanFilters[group.key] || [];
        title.textContent = group.label + (selected.length ? ` · ${selected.length} seleccionados` : '');
        row.setAttribute('aria-labelledby',title.id);
        row.appendChild(title);

        const search = document.createElement('input');
        search.type = 'search';
        search.className = 'kanban-filter-search';
        search.placeholder = 'Buscar ' + group.label.toLowerCase();
        search.setAttribute('aria-label','Buscar ' + group.label.toLowerCase());
        search.dataset.filterFocus = 'search:' + group.key;
        search.value = state.query;
        row.appendChild(search);

        const list = document.createElement('div');
        list.className = 'kanban-filter-results';
        row.appendChild(list);

        const paging = document.createElement('div');
        paging.className = 'kanban-filter-pages';
        const prev = document.createElement('button');
        const next = document.createElement('button');
        for (const button of [prev,next]) button.type='button';
        prev.textContent = 'Anterior';
        next.textContent = 'Siguiente';
        prev.setAttribute('aria-label','Página anterior de ' + group.label);
        next.setAttribute('aria-label','Página siguiente de ' + group.label);
        const count = document.createElement('span');
        count.className = 'text-xs text-slate-400';
        count.setAttribute('aria-live','polite');
        paging.append(prev,count,next);
        row.appendChild(paging);

        const renderOptions = () => {
            const query = state.query.trim().toLocaleLowerCase();
            const hits = group.options.filter(option => option.label.toLocaleLowerCase().includes(query)
                || option.value.toLocaleLowerCase().includes(query));
            const pages = Math.max(1,Math.ceil(hits.length/KANBAN_FILTER_PAGE_SIZE));
            state.page = Math.min(Math.max(0,state.page),pages-1);
            const first = state.page*KANBAN_FILTER_PAGE_SIZE;
            list.replaceChildren();
            for (const option of hits.slice(first,first+KANBAN_FILTER_PAGE_SIZE)) {
                const active = selected.includes(option.value);
                const button = document.createElement('button');
                button.type = 'button';
                button.textContent = option.label;
                button.dataset.filterFocus = group.key + ':' + option.value;
                button.setAttribute('aria-pressed',String(active));
                button.className = 'filter-pill px-3 py-1 text-xs font-bold rounded-full border transition-all ' +
                    (active ? (option.color || 'bg-emerald-500 text-slate-950 border-emerald-500') : 'text-slate-300 border-slate-700 hover:border-slate-500');
                button.onclick = () => {
                    const choices = kanbanFilters[group.key] || [];
                    kanbanFilters[group.key] = active ? choices.filter(value => value !== option.value) : [...choices,option.value];
                    renderDashboard();
                };
                list.appendChild(button);
            }
            count.textContent = hits.length ? `${first+1}–${Math.min(first+KANBAN_FILTER_PAGE_SIZE,hits.length)} de ${hits.length}` : 'Sin resultados';
            prev.disabled = state.page === 0;
            next.disabled = state.page >= pages-1;
        };
        search.addEventListener('input', () => {state.query=search.value;state.page=0;renderOptions();});
        prev.onclick = () => {state.page--;renderOptions();};
        next.onclick = () => {state.page++;renderOptions();};
        renderOptions();
        container.appendChild(row);
    }
    selector.onchange = () => {
        kanbanFilterView.group = selector.value;
        for (const row of container.querySelectorAll('[data-filter-group]')) row.dataset.current = String(row.dataset.filterGroup === selector.value);
    };
    if (!panel.dataset.escapeListener) {
        panel.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !panel.hidden) {
                event.preventDefault();
                toggleKanbanFilters();
            }
        });
        document.getElementById('kanban-filters-toggle')?.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !panel.hidden) {
                event.preventDefault();
                toggleKanbanFilters();
            }
        });
        panel.dataset.escapeListener = 'true';
    }
    syncKanbanFilterPanel();
    if (focusKey && !panel.hidden) {
        const target = [...container.querySelectorAll('[data-filter-focus]')].find(el => el.dataset.filterFocus === focusKey);
        target?.focus({preventScroll:true});
    }
}

let __workspaces__ = [];

async function renderWorkspaceSelector() {
    const slot = document.getElementById('header-status-slot');
    if (!slot) return;

    const currentWs = window.githubApi.getActiveWorkspace();

    if (__workspaces__.length === 0) {
        try {
            const orgsRes = await window.githubApi.fetchFileWithSha('_data/organizations.json');
            if (orgsRes && orgsRes.content && orgsRes.content.organizations) {
                __workspaces__ = await window.hydrateWorkspaceOrganizations(orgsRes.content.organizations);
            } else {
                __workspaces__ = [{ id: 'hypenosys', name: 'Hypenosys', createdBy: 'Axlfc', createdAt: '2025-01-01T00:00:00.000Z', isDefault: true }];
            }
        } catch (e) {
            console.error('[WORKSPACE] Failed to load organizations, using fallback:', e);
            __workspaces__ = [{ id: 'hypenosys', name: 'Hypenosys', createdBy: 'Axlfc', createdAt: '2025-01-01T00:00:00.000Z', isDefault: true }];
        }
    }

    let currentWsName = 'Hypenosys';
    if (currentWs === 'personal') {
        currentWsName = 'Kanban Personal';
    } else {
        const found = __workspaces__.find(w => w.id === currentWs);
        if (found) currentWsName = found.name;
    }

    let itemsHtml = '';

    // Organizations Section
    itemsHtml += `<div class="px-3 py-1 text-[9px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-900">Organizaciones</div>`;
    const filteredWorkspaces = window.getUserOrganizations ? window.getUserOrganizations(__workspaces__) : [];
    filteredWorkspaces.forEach(w => {
        const activeClass = currentWs === w.id ? 'text-indigo-400 font-bold bg-slate-900' : 'text-slate-300';
        itemsHtml += `
            <div class="flex items-center justify-between w-full hover:bg-slate-800/80 transition-colors" style="padding-right: 0.5rem;">
                <button onclick="switchWorkspace('${w.id}')" class="flex items-center flex-grow px-4 py-2 text-xs text-left ${activeClass}" style="border: none; background: transparent; outline: none;">
                    <i class="fa-solid fa-building mr-2 text-[10px] opacity-70"></i> ${w.name}
                </button>
                <button onclick="event.stopPropagation(); openManageMembersModal('${w.id}')" class="p-1.5 text-slate-500 hover:text-indigo-400 transition-colors" style="border: none; background: transparent; outline: none;" title="Gestionar miembros">
                    <i class="fa-solid fa-cog text-[11px]"></i>
                </button>
            </div>
        `;
    });

    // Personal Section
    itemsHtml += `<div class="px-3 py-1 text-[9px] font-bold text-slate-500 uppercase tracking-widest border-t border-b border-slate-900 mt-1">Personal</div>`;
    const personalActive = currentWs === 'personal' ? 'text-indigo-400 font-bold bg-slate-900' : 'text-slate-300';
    itemsHtml += `
        <button onclick="switchWorkspace('personal')" class="flex items-center w-full px-4 py-2 text-xs text-left hover:bg-slate-800 transition-colors ${personalActive}">
            <i class="fa-solid fa-user mr-2 text-[10px] opacity-70"></i> Kanban Personal
        </button>
    `;

    // Actions Section
    itemsHtml += `<div class="border-t border-slate-900 my-1"></div>`;
    itemsHtml += `
        <button onclick="promptCreateOrganization()" class="flex items-center w-full px-4 py-2 text-xs text-left text-emerald-400 hover:bg-slate-800 transition-colors font-bold">
            <i class="fa-solid fa-plus mr-2 text-[10px]"></i> Nueva Organización
        </button>
    `;

    slot.innerHTML = `
        <div class="relative inline-block text-left" id="workspace-selector-container" style="z-index: 4000; max-width: min(100%, 90vw);">
            <button type="button" class="flex items-center gap-2 px-3 py-1.5 bg-slate-900/60 border border-slate-800 rounded-lg text-xs font-bold text-slate-300 hover:text-white hover:border-slate-700 transition-all focus:outline-none" id="workspace-menu-button" aria-controls="workspace-menu" aria-expanded="false">
                <i class="fa-solid ${currentWs === 'personal' ? 'fa-user' : 'fa-building'} text-indigo-400"></i>
                <span>${currentWsName}</span>
                <i class="fa-solid fa-chevron-down text-slate-500 text-[10px]"></i>
            </button>

            <div id="workspace-menu" class="hidden absolute right-0 z-50 mt-2 w-56 origin-top-right rounded-xl bg-slate-950 border border-slate-800 shadow-2xl ring-1 ring-black ring-opacity-5 focus:outline-none overflow-y-auto" style="max-width:min(90vw,19rem); max-height:min(65dvh,420px); overscroll-behavior:contain;" role="group" aria-label="Organizaciones">
                <div class="py-1">
                    ${itemsHtml}
                </div>
            </div>
        </div>
    `;

    const btn = document.getElementById('workspace-menu-button');
    const menu = document.getElementById('workspace-menu');
    if (btn && menu) {
        const fit = () => {
            menu.style.transform = '';
            if (window.matchMedia('(max-width: 1023px)').matches) return;
            const rect = menu.getBoundingClientRect();
            const offset = rect.left < 8 ? 8 - rect.left : Math.min(0, window.innerWidth - 8 - rect.right);
            menu.style.transform = offset ? `translateX(${offset}px)` : '';
        };
        const close = (restoreFocus = false) => {
            menu.classList.add('hidden');
            btn.setAttribute('aria-expanded','false');
            if (restoreFocus) btn.focus();
        };
        btn.onclick = event => {
            event.stopPropagation();
            if (!menu.classList.contains('hidden')) { close(); return; }
            menu.classList.remove('hidden');
            btn.setAttribute('aria-expanded','true');
            fit();
        };
        menu.addEventListener('keydown', event => {
            if (event.key === 'Escape') {event.preventDefault();event.stopPropagation();close(true);}
        });
        btn.addEventListener('keydown',event => {
            if (event.key === 'Escape' && !menu.classList.contains('hidden')) {
                event.preventDefault();event.stopPropagation();close(true);
            }
            if (event.key === 'ArrowDown') {
                event.preventDefault();
                if (menu.classList.contains('hidden')) btn.click();
                menu.querySelector('button')?.focus();
            }
        });
        if (!window._workspaceMenuOutsideListener) {
            const closeOutside = event => {
                const currentButton = document.getElementById('workspace-menu-button');
                const currentMenu = document.getElementById('workspace-menu');
                if (currentButton && currentMenu && !currentButton.contains(event.target) && !currentMenu.contains(event.target)) {
                    currentMenu.classList.add('hidden');
                    currentButton.setAttribute('aria-expanded','false');
                }
            };
            document.addEventListener('click', closeOutside);
            document.addEventListener('focusin',closeOutside);
            window.addEventListener('resize', () => {
                const currentMenu = document.getElementById('workspace-menu');
                const currentButton = document.getElementById('workspace-menu-button');
                if (currentMenu && currentButton && !currentMenu.classList.contains('hidden')) {
                    currentMenu.classList.add('hidden');
                    currentButton.setAttribute('aria-expanded','false');
                }
            });
            window._workspaceMenuOutsideListener = true;
        }
    }
}

window.switchWorkspace = async (ws) => {
    if (ws !== 'personal' && !getUserOrganizations(__workspaces__).some(item => item.id === ws)) {
        showToast('No perteneces a esta organización', 'warning');
        return;
    }
    await window.githubApi.setActiveWorkspace(ws);
    // Reset active filters to prevent filtering issues on workspace change
    activeFilter = null;
    activeStageFilter = null;
    kanbanFilters = {
        tags: [],
        members: [],
        agents: [],
        repos: [],
        states: [],
        milestones: [],
        themes: [],
        priorities: [],
        sections: [],
        orgs: []
    };

    // Clear last sync data string to force a full re-render of the new workspace dataset
    window._lastDataString = null;

    try {
        await refreshDashboardData();
    } catch (err) {
        console.error('[WORKSPACE] Failed to refresh workspace data:', err);
    }
};

function getActiveOrgCreator() {
    const ws = (window.githubApi && window.githubApi.getActiveWorkspace) ? window.githubApi.getActiveWorkspace() : 'hypenosys';
    if (ws === 'personal') return null;
    const workspaces = window.__workspaces__ || (typeof __workspaces__ !== 'undefined' ? __workspaces__ : []);
    const org = Array.isArray(workspaces) ? workspaces.find(w => w && w.id === ws) : null;
    return (org && org.createdBy) ? org.createdBy : null;
}

function isWritePermissionError(e) {
    if (!e) return false;
    // Guard: Si el workspace activo es 'personal', las escrituras van a localStorage (no GitHub API)
    const activeWs = (window.githubApi && window.githubApi.getActiveWorkspace) ? window.githubApi.getActiveWorkspace() : null;
    if (activeWs === 'personal') {
        return false;
    }

    const isStatus403Or404 = e.status === 403 || e.status === 404;

    const hasToken = (window.githubApi && typeof window.githubApi.getAuthToken === 'function' && !!window.githubApi.getAuthToken()) ||
                     (window.githubApi && !!window.githubApi.token) ||
                     !!sessionStorage.getItem('gh_access_token') ||
                     !!localStorage.getItem('gh_access_token') ||
                     !!localStorage.getItem('github_token');

    return isStatus403Or404 && hasToken;
}

function getOrgWritePermissionErrorMessage(e) {
    if (isWritePermissionError(e)) {
        const creator = getActiveOrgCreator();
        if (creator) {
            return `No tienes permisos de escritura en el repositorio de GitHub (hypenosys/hypenosys.github.io). Pide a ${creator} (creador/admin) que te añada como colaborador con permiso 'Write'.`;
        }
        return "No tienes permisos de escritura en el repositorio de GitHub (hypenosys/hypenosys.github.io). Contacta con un administrador de la organización para solicitar acceso.";
    }
    return null;
}

function showWritePermissionModal(createdByParam) {
    const creatorName = createdByParam || getActiveOrgCreator();

    let modal = document.getElementById('write-permission-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'write-permission-modal';
        modal.className = 'fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm hidden';
        document.body.appendChild(modal);
    }

    const adminMessage = creatorName
        ? `Contacta con <span class="font-semibold text-purple-400">${creatorName}</span> para solicitar acceso.`
        : `Contacta con un administrador de la organización para solicitar acceso.`;

    modal.innerHTML = `
        <div class="bg-slate-950 border border-amber-500/30 rounded-2xl p-6 max-w-md w-full shadow-2xl relative space-y-4">
            <div class="flex justify-between items-center border-b border-slate-800 pb-3">
                <h3 class="text-base font-bold text-slate-100 flex items-center gap-2">
                    <i class="fa-solid fa-lock text-amber-400"></i> Permisos Insuficientes
                </h3>
                <button id="close-write-perm-modal-top" type="button" class="text-slate-400 hover:text-white p-1 transition-colors">
                    <i class="fa-solid fa-xmark text-lg"></i>
                </button>
            </div>

            <p class="text-sm text-slate-300 leading-relaxed">
                No tienes permisos de escritura en este repositorio. ${adminMessage}
            </p>

            <div class="pt-2 flex justify-end">
                <button id="close-write-perm-modal-btn" type="button" class="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-medium text-xs rounded-xl transition-all shadow-lg shadow-purple-900/30">
                    Entendido
                </button>
            </div>
        </div>
    `;

    modal.classList.remove('hidden');

    const closeModal = () => modal.classList.add('hidden');
    document.getElementById('close-write-perm-modal-top').onclick = closeModal;
    document.getElementById('close-write-perm-modal-btn').onclick = closeModal;
}

window.isWritePermissionError = isWritePermissionError;
window.showWritePermissionModal = showWritePermissionModal;
window.getOrgWritePermissionErrorMessage = getOrgWritePermissionErrorMessage;

window.promptCreateOrganization = () => {
    let modal = document.getElementById('create-org-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'create-org-modal';
        modal.className = 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm hidden';
        document.body.appendChild(modal);
    }

    modal.innerHTML = `
        <div class="bg-slate-950 border border-purple-500/30 rounded-2xl p-6 max-w-md w-full shadow-2xl relative space-y-4">
            <div class="flex justify-between items-center border-b border-slate-800 pb-3">
                <h3 class="text-base font-bold text-slate-100 flex items-center gap-2">
                    <i class="fa-solid fa-plus text-emerald-400"></i> Crear organización
                </h3>
                <button id="close-create-org-modal-top" type="button" class="text-slate-400 hover:text-white p-1 transition-colors">
                    <i class="fa-solid fa-xmark text-lg"></i>
                </button>
            </div>

            <p class="text-xs text-slate-300 leading-relaxed">
                Introduce el nombre de la nueva organización para crear un nuevo espacio de trabajo compartido.
            </p>

            <div id="create-org-error" class="hidden text-xs text-rose-400 bg-rose-950/50 border border-rose-800/50 p-2.5 rounded-lg leading-relaxed"></div>

            <div class="space-y-1.5">
                <label for="create-org-input" class="block text-xs font-semibold text-slate-300">Nombre de la organización</label>
                <input type="text" id="create-org-input" placeholder="Ej. Mi Proyecto / Startup" class="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors">
            </div>

            <div class="pt-2 flex justify-end gap-2 border-t border-slate-800">
                <button id="close-create-org-modal-bottom" type="button" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-lg transition-colors">
                    Cancelar
                </button>
                <button id="btn-submit-create-org" type="button" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5">
                    <i class="fa-solid fa-plus text-[10px]"></i> <span id="btn-submit-create-org-text">Crear</span>
                </button>
            </div>
        </div>
    `;

    const input = document.getElementById('create-org-input');
    const errEl = document.getElementById('create-org-error');
    const submitBtn = document.getElementById('btn-submit-create-org');
    const submitBtnText = document.getElementById('btn-submit-create-org-text');
    const closeBtnTop = document.getElementById('close-create-org-modal-top');
    const closeBtnBottom = document.getElementById('close-create-org-modal-bottom');

    input.value = '';
    errEl.classList.add('hidden');
    errEl.textContent = '';
    submitBtn.disabled = false;
    submitBtnText.textContent = 'Crear';

    modal.classList.remove('hidden');
    setTimeout(() => input.focus(), 50);

    const closeModal = () => modal.classList.add('hidden');

    if (closeBtnTop) closeBtnTop.addEventListener('click', closeModal);
    if (closeBtnBottom) closeBtnBottom.addEventListener('click', closeModal);

    modal.onclick = (e) => {
        if (e.target === modal) closeModal();
    };

    const handleCreate = async () => {
        errEl.classList.add('hidden');
        errEl.textContent = '';

        const orgName = input.value.trim();
        if (!orgName) {
            errEl.textContent = 'El nombre de la organización no puede estar vacío.';
            errEl.classList.remove('hidden');
            return;
        }

        const orgId = orgName.toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');

        if (!orgId) {
            errEl.textContent = 'Nombre de organización inválido.';
            errEl.classList.remove('hidden');
            return;
        }

        if (orgId === 'hypenosys' || orgId === 'personal') {
            errEl.textContent = 'Ese ID de organización está reservado.';
            errEl.classList.remove('hidden');
            return;
        }

        const workspaces = __workspaces__ || [];
        if (workspaces.some(w => w.id === orgId)) {
            errEl.textContent = 'La organización ya existe.';
            errEl.classList.remove('hidden');
            return;
        }

        submitBtn.disabled = true;
        submitBtnText.textContent = 'Creando...';

        if (window.hypeToast) {
            window.hypeToast('Creando organización en GitHub...', 'info');
        }

        try {
            const creator = window.githubApi?.user?.login;
            if (!creator) throw new Error('Inicia sesión con GitHub para crear una organización.');
            const now = new Date().toISOString();
            const creatorMember = { handle: creator.toLowerCase(), teams: [], roles: [] };
            const metadata = {
                id: orgId, name: orgName, createdBy: creator,
                createdAt: now, isDefault: false, members: [creatorMember],
                schema_version: '1.0.0'
            };
            // First create authoritative membership metadata. Index remains
            // non-sharded for task storage until an explicit tasks migration.
            await window.githubApi.atomicWrite(
                `_data/orgs/${orgId}/meta.json`,
                () => metadata,
                `feat: crear metadata para ${orgName}`,
                { createIfMissing: true, initialContent: metadata }
            );
            const indexResult = await window.githubApi.atomicWrite('_data/organizations.json', db => {
                if (!Array.isArray(db.organizations)) db.organizations = [];
                if (db.organizations.some(w => w.id === orgId)) throw new Error('La organización ya existe.');
                db.organizations.push({
                    id: orgId, name: orgName, createdBy: creator,
                    createdAt: now, isDefault: false, isSharded: false,
                    members: [creatorMember]
                });
                return db;
            }, `feat: nueva organización ${orgName} añadida`);

            const newOrg = { ...metadata, isSharded: false };
            __workspaces__ = [...__workspaces__.filter(org => org.id !== orgId), newOrg];
            window.__workspaces__ = __workspaces__;
            if (window.hypeToast) window.hypeToast('Organización creada correctamente ✓', 'success');
            closeModal();
            await window.switchWorkspace(orgId);
        } catch (e) {
            console.error('[WORKSPACE] Failed to create organization:', e);
            if (isWritePermissionError(e)) {
                showWritePermissionModal();
            } else {
                errEl.textContent = 'Fallo al crear la organización: ' + e.message;
                errEl.classList.remove('hidden');
            }
            submitBtn.disabled = false;
            submitBtnText.textContent = 'Crear';
        }
    };

    submitBtn.addEventListener('click', handleCreate);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleCreate();
        }
    });
};

function renderLocalWorkspaceActions() {
    const container = document.getElementById('local-kanban-actions');
    if (!container) return;

    const currentWs = window.githubApi.getActiveWorkspace();
    if (currentWs !== 'personal') {
        container.innerHTML = '';
        return;
    }

    const userOrgs = window.getUserOrganizations ? window.getUserOrganizations(__workspaces__) : [];
    let ctaHtml = '';

    if (userOrgs.length === 0) {
        ctaHtml = `
            <div class="no-org-cta-banner">
                <div class="flex items-center gap-2">
                    <i class="fa-solid fa-users text-indigo-400"></i>
                    <span class="cta-text text-xs text-slate-300 font-medium hidden sm:inline">No perteneces a ninguna organización.</span>
                </div>
                <div class="cta-actions flex items-center gap-2">
                    <button id="btn-join-org" type="button" class="btn-cta-join text-xs font-bold px-3 py-1.5 rounded-lg border border-purple-500/40 bg-purple-500/10 text-purple-300 hover:bg-purple-500/20 transition-all flex items-center gap-1.5">
                        <i class="fa-solid fa-user-plus text-[10px]"></i> Unirse a una organización
                    </button>
                    <button id="btn-create-org" type="button" class="btn-cta-create text-xs font-bold px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-all flex items-center gap-1.5">
                        <i class="fa-solid fa-plus text-[10px]"></i> Crear organización
                    </button>
                </div>
            </div>
        `;
    }

    container.innerHTML = `
        ${ctaHtml}
        <button id="btn-export-personal" type="button" class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-3 rounded-lg text-sm transition-all flex items-center gap-1.5" title="Exportar tareas locales como JSON">
            <i class="fa-solid fa-file-export"></i> <span class="hidden md:inline">Exportar</span>
        </button>
        <button id="btn-import-personal" type="button" class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-3 rounded-lg text-sm transition-all flex items-center gap-1.5" title="Importar tareas locales desde JSON">
            <i class="fa-solid fa-file-import"></i> <span class="hidden md:inline">Importar</span>
        </button>
        <input type="file" id="import-personal-file" class="hidden" accept=".json">
    `;

    const joinBtn = document.getElementById('btn-join-org');
    if (joinBtn) {
        joinBtn.addEventListener('click', () => {
            window.openJoinOrganizationModal();
        });
    }

    const createBtn = document.getElementById('btn-create-org');
    if (createBtn) {
        createBtn.addEventListener('click', () => {
            if (window.promptCreateOrganization) window.promptCreateOrganization();
        });
    }

    const exportBtn = document.getElementById('btn-export-personal');
    if (exportBtn) {
        exportBtn.addEventListener('click', () => {
            if (window.exportPersonalKanban) window.exportPersonalKanban();
        });
    }

    const importBtn = document.getElementById('btn-import-personal');
    const importInput = document.getElementById('import-personal-file');
    if (importBtn && importInput) {
        importBtn.addEventListener('click', () => {
            importInput.click();
        });
        importInput.addEventListener('change', (e) => {
            if (window.importPersonalKanban) window.importPersonalKanban(e);
        });
    }
}

window.openJoinOrganizationModal = () => {
    let modal = document.getElementById('join-org-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'join-org-modal';
        modal.className = 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm hidden';
        document.body.appendChild(modal);
    }

    const orgs = __workspaces__ || [];
    let listHtml = '';

    if (orgs.length === 0) {
        listHtml = `<p class="text-xs text-slate-400 py-4 text-center">No hay organizaciones disponibles actualmente.</p>`;
    } else {
        listHtml = orgs.map(org => `
            <div class="p-3 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-between gap-3">
                <div>
                    <div class="font-bold text-slate-200 text-sm flex items-center gap-2">
                        <i class="fa-solid fa-building text-indigo-400 text-xs"></i>
                        <span>${org.name}</span>
                    </div>
                    <div class="text-xs text-slate-400 mt-0.5">
                        Creada por <span class="text-purple-400 font-semibold">${org.createdBy || 'un administrador'}</span>
                    </div>
                </div>
                <div class="text-[11px] text-emerald-400 bg-emerald-950/60 border border-emerald-800/50 px-2.5 py-1 rounded-md font-semibold text-right">
                    Pide a <span class="underline">${org.createdBy || 'un admin'}</span> que te añada desde "Gestionar miembros"
                </div>
            </div>
        `).join('');
    }

    modal.innerHTML = `
        <div class="bg-slate-950 border border-purple-500/30 rounded-2xl p-6 max-w-md w-full shadow-2xl relative space-y-4">
            <div class="flex justify-between items-center border-b border-slate-800 pb-3">
                <h3 class="text-base font-bold text-slate-100 flex items-center gap-2">
                    <i class="fa-solid fa-user-plus text-purple-400"></i> Unirse a una organización
                </h3>
                <button id="close-join-org-modal" type="button" class="text-slate-400 hover:text-white p-1 transition-colors">
                    <i class="fa-solid fa-xmark text-lg"></i>
                </button>
            </div>
            <p class="text-xs text-slate-300 leading-relaxed">
                Para unirte a una organización existente, solicítaselo a su creador o administrador. Ellos pueden añadirte utilizando la opción <strong>"Gestionar miembros"</strong> (<i class="fa-solid fa-cog text-[10px]"></i>) en el selector de organizaciones.
            </p>
            <div class="space-y-2.5 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                ${listHtml}
            </div>
            <div class="pt-2 text-right border-t border-slate-800">
                <button id="btn-close-join-modal-bottom" type="button" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-lg transition-colors">
                    Entendido
                </button>
            </div>
        </div>
    `;

    modal.classList.remove('hidden');

    const closeModal = () => modal.classList.add('hidden');

    const closeBtnTop = document.getElementById('close-join-org-modal');
    const closeBtnBottom = document.getElementById('btn-close-join-modal-bottom');

    if (closeBtnTop) closeBtnTop.addEventListener('click', closeModal);
    if (closeBtnBottom) closeBtnBottom.addEventListener('click', closeModal);

    modal.onclick = (e) => {
        if (e.target === modal) closeModal();
    };
};

window.exportPersonalKanban = () => {
    const username = (window.githubApi.user && window.githubApi.user.login) ? window.githubApi.user.login.toLowerCase() : 'guest';
    const tasksData = localStorage.getItem(`hypenosys_personal_kanban_tasks_${username}`);
    const archiveData = localStorage.getItem(`hypenosys_personal_kanban_archive_${username}`);

    const exportPayload = {
        schema_version: "1.2.0",
        exported_at: new Date().toISOString(),
        tasks: tasksData ? JSON.parse(tasksData).tasks : [],
        archive: archiveData ? JSON.parse(archiveData).tasks : []
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportPayload, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `kanban_personal_${new Date().toISOString().slice(0,10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    if (window.hypeToast) {
        window.hypeToast("Exportación completada ✓", "success");
    }
};

window.triggerImportPersonalKanban = () => {
    document.getElementById('import-personal-file')?.click();
};

window.importPersonalKanban = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (!data || !Array.isArray(data.tasks)) {
                throw new Error("El archivo JSON no tiene un formato válido (debe contener un array 'tasks').");
            }

            const username = (window.githubApi.user && window.githubApi.user.login) ? window.githubApi.user.login.toLowerCase() : 'guest';

            // Save tasks
            const tasksPayload = {
                schema_version: data.schema_version || "1.2.0",
                last_updated: new Date().toISOString(),
                last_updated_by: "Importador",
                tasks: data.tasks
            };
            localStorage.setItem(`hypenosys_personal_kanban_tasks_${username}`, JSON.stringify(tasksPayload));

            // Save archive
            const archivePayload = {
                schema_version: data.schema_version || "1.2.0",
                last_updated: new Date().toISOString(),
                last_updated_by: "Importador",
                tasks: data.archive || []
            };
            localStorage.setItem(`hypenosys_personal_kanban_archive_${username}`, JSON.stringify(archivePayload));

            if (window.hypeToast) {
                window.hypeToast("Importación completada ✓", "success");
            } else {
                alert("Importación completada con éxito.");
            }

            window.location.reload();
        } catch (err) {
            console.error('[IMPORT] Failed:', err);
            alert("Error al importar el archivo: " + err.message);
        }
    };
    reader.readAsText(file);
};

// --- GESTIÓN DE MIEMBROS POR ORGANIZACIÓN (MODAL) ---

let activeManageOrgId = null;

window.openManageMembersModal = (orgId) => {
    activeManageOrgId = orgId;
    const org = __workspaces__.find(w => w.id === orgId);
    if (!org) return;

    document.getElementById('manage-members-title').textContent = `Gestionar Miembros`;
    document.getElementById('manage-members-subtitle').textContent = `Organización: ${org.name}`;
    document.getElementById('add-member-input').value = '';
    document.getElementById('add-member-error').classList.add('hidden');

    renderManageMembersList(org);

    document.getElementById('manage-members-modal').classList.remove('hidden');
};

window.closeManageMembersModal = () => {
    document.getElementById('manage-members-modal').classList.add('hidden');
    activeManageOrgId = null;
};

function canManageOrganizationMembers(org) {
    const signedIn = String(window.githubApi?.user?.login || '').toLowerCase();
    return !!signedIn && (window.githubApi?.user?.isAdmin === true || signedIn === String(org?.createdBy || '').toLowerCase());
}

function renderManageMembersList(org) {
    const container = document.getElementById('manage-members-list');
    if (!container || !org) return;
    container.replaceChildren();
    const canEdit = canManageOrganizationMembers(org);
    const addButton = document.getElementById('add-member-btn');
    if (addButton) addButton.disabled = !canEdit;
    const members = Array.isArray(org.members) ? org.members : [];
    if (!members.length) {
        const empty = document.createElement('p');
        empty.className = 'text-xs text-slate-400 py-2';
        empty.textContent = 'Esta organización aún no tiene miembros.';
        container.appendChild(empty);
    }
    for (const member of members) {
        const handle = String(typeof member === 'string' ? member : member?.handle || '').trim();
        if (!handle) continue;
        const row = document.createElement('div');
        row.className = 'flex justify-between items-center bg-slate-900/60 p-2 rounded border border-slate-800/80 mb-2';
        const label = document.createElement('span');
        label.className = 'text-xs font-bold text-slate-200';
        label.textContent = (MEMBER_MAPPING[handle.toLowerCase()] || handle) + ' (' + handle + ')';
        row.appendChild(label);
        if (canEdit && handle.toLowerCase() !== String(org.createdBy || '').toLowerCase()) {
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'text-slate-500 hover:text-red-400 p-2';
            remove.textContent = 'Eliminar';
            remove.setAttribute('aria-label', 'Eliminar a ' + handle);
            remove.addEventListener('click', () => window.handleRemoveOrgMember(handle));
            row.appendChild(remove);
        }
        container.appendChild(row);
    }
}

function applyOrganizationMembers(orgId, metadata) {
    __workspaces__ = __workspaces__.map(org => org.id === orgId
        ? { ...org, ...metadata, members: metadata.members || [] }
        : org);
    window.__workspaces__ = __workspaces__;
    const updated = __workspaces__.find(org => org.id === orgId);
    renderManageMembersList(updated);
    loadWorkspaceMembers();
    renderDashboard();
}

window.handleAddOrgMember = async () => {
    const input = document.getElementById('add-member-input');
    const error = document.getElementById('add-member-error');
    const org = __workspaces__.find(item => item.id === activeManageOrgId);
    if (!input || !error || !org) return;
    error.classList.add('hidden');
    const handle = input.value.trim().toLowerCase();
    if (!canManageOrganizationMembers(org)) {
        error.textContent = 'Solo la persona creadora o un administrador global puede gestionar miembros.';
        error.classList.remove('hidden');
        return;
    }
    if (!/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/.test(handle)) {
        error.textContent = 'Introduce un nombre de usuario de GitHub válido.';
        error.classList.remove('hidden');
        return;
    }
    if ((org.members || []).some(item => String(typeof item === 'string' ? item : item?.handle || '').toLowerCase() === handle)) {
        error.textContent = 'El usuario ya pertenece a esta organización.';
        error.classList.remove('hidden');
        return;
    }
    try {
        const path = `_data/orgs/${org.id}/meta.json`;
        const result = await window.githubApi.atomicWrite(path, db => {
            db.members = Array.isArray(db.members) ? db.members : [];
            if (db.members.some(item => String(typeof item === 'string' ? item : item?.handle || '').toLowerCase() === handle))
                return { content: db, changed: false };
            db.members.push({ handle, teams: [], roles: [] });
            return db;
        }, `chore: añadir miembro ${handle} a ${org.name}`, {
            createIfMissing: true,
            initialContent: { id: org.id, name: org.name, createdBy: org.createdBy, members: org.members || [], schema_version: '1.0.0' }
        });
        if (!result.success) throw new Error('GitHub no confirmó la operación.');
        applyOrganizationMembers(org.id, result.content);
        input.value = '';
        window.hypeToast?.('Miembro añadido correctamente ✓', 'success');
    } catch (err) {
        console.error('[MEMBER] Failed to add member', err);
        error.textContent = 'Fallo al guardar: ' + err.message;
        error.classList.remove('hidden');
        if (typeof isWritePermissionError === 'function' && isWritePermissionError(err)) showWritePermissionModal();
    }
};

window.handleRemoveOrgMember = async username => {
    const org = __workspaces__.find(item => item.id === activeManageOrgId);
    if (!org || !canManageOrganizationMembers(org)) return;
    const handle = String(username || '').toLowerCase();
    if (handle === String(org.createdBy || '').toLowerCase()) {
        window.hypeToast?.('No puedes eliminar a la persona creadora.', 'warning');
        return;
    }
    if (!confirm(`¿Eliminar a ${handle} de ${org.name}?`)) return;
    try {
        const path = `_data/orgs/${org.id}/meta.json`;
        const result = await window.githubApi.atomicWrite(path, db => {
            db.members = (db.members || []).filter(item =>
                String(typeof item === 'string' ? item : item?.handle || '').toLowerCase() !== handle
            );
            return db;
        }, `chore: eliminar miembro ${handle} de ${org.name}`);
        if (!result.success) throw new Error('GitHub no confirmó la operación.');
        applyOrganizationMembers(org.id, result.content);
        window.hypeToast?.('Miembro eliminado ✓', 'success');
    } catch (err) {
        console.error('[MEMBER] Failed to remove member', err);
        window.hypeToast?.('Error guardando en GitHub: ' + err.message, 'error');
        if (typeof isWritePermissionError === 'function' && isWritePermissionError(err)) showWritePermissionModal();
    }
};
