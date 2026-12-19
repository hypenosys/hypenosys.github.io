/**
 * ============================================================
 * HYPENOSYS GITHUB CONTENT API — ATOMIC TRANSACTION ENGINE
 * Capa de escritura segura para archivos _data/*.json
 * ============================================================
 */

const GITHUB_API_BASE = 'https://api.github.com';
const REPO_OWNER = 'hypenosys';
const REPO_NAME = 'hypenosys.github.io';
const DATA_BRANCH = (window.HY_OAUTH_CONFIG && window.HY_OAUTH_CONFIG.dataBranch) || 'develop';

/**
 * Recupera el token de OAuth de GitHub desde sessionStorage o localStorage.
 * @returns {string|null} El token de acceso de GitHub o null si no existe.
 */
function getAuthToken() {
    const token = sessionStorage.getItem('gh_access_token') ||
        localStorage.getItem('gh_access_token') ||
        localStorage.getItem('github_token');

    if (!token || typeof token !== 'string' || token.length < 10) {
        return null;
    }
    return token.trim();
}

/**
 * Genera las cabeceras estándar para las peticiones a la API de GitHub.
 * @returns {Object} Objeto con las cabeceras de autorización y aceptación.
 */
function getHeaders() {
    const token = getAuthToken();
    if (!token) return { 'Accept': 'application/vnd.github.v3+json' };
    return {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/vnd.github.v3+json'
    };
}

// ─── VALIDACIÓN DE AUTENTICACIÓN ────────────────────────────────

/**
 * Valida el token actual contra la API de GitHub y recupera la información del usuario.
 * @returns {Promise<Object>} Resultado de la validación { valid: boolean, user: Object|null, error: string|null }.
 */
async function validateToken() {
    try {
        const token = getAuthToken();
        if (!token) return { valid: false, user: null, error: 'No token' };

        const resp = await fetch(`${GITHUB_API_BASE}/user`, {
            headers: getHeaders()
        });

        if (!resp.ok) {
            if (resp.status === 401) {
                console.warn('[GITHUB-API] Token expired or invalid (401)');
            }
            return { valid: false, user: null, status: resp.status };
        }

        const user = await resp.json();

        if (!user || !user.login) {
            return { valid: false, user: null };
        }

        // Capa de permisos: Cargar fuente de verdad desde team_profiles.json
        let isTeamMember = false;
        let isAdmin = false;
        const userLogin = user.login.toLowerCase();

        try {
            const teamRes = await fetch('/assets/data/team_profiles.json', { cache: 'no-store' });
            if (teamRes.ok) {
                const teamData = await teamRes.json();
                const members = teamData.members || {};
                for (const [key, m] of Object.entries(members)) {
                    const usernames = [
                        key,
                        m.github_username,
                        m.github_login
                    ].filter(Boolean).map(u => u.toLowerCase());

                    if (usernames.includes(userLogin)) {
                        isTeamMember = true;
                        isAdmin = !!m.is_admin;
                        break;
                    }
                }
            }
        } catch (tpErr) {
            // Fail closed: si no se puede verificar la autorización, no se conceden privilegios.
            console.warn('[GITHUB-API] No se pudo verificar team_profiles.json; privilegios denegados:', tpErr);
            isTeamMember = false;
            isAdmin = false;
        }

        user.isTeamMember = isTeamMember;
        user.isAdmin = isAdmin;

        console.log(`[GITHUB-API] Authenticated as ${user.login} (Team: ${user.isTeamMember}, Admin: ${user.isAdmin})`);
        return { valid: true, user };
    } catch (err) {
        console.error('[GITHUB-API] Validation error:', err);
        return { valid: false, user: null, error: err.message };
    }
}

// ─── SHARDING Y WORKSPACE HELPERS ──────────────────────────────

const _shardedWorkspaceCache = new Set();

/**
 * Obtiene el workspace activo.
 * @returns {string} ID del workspace activo (default 'hypenosys').
 */
function getActiveWorkspace() {
    return localStorage.getItem('hy_active_workspace') || 'hypenosys';
}

/**
 * Obtiene la ruta shardeada de tareas para un workspace.
 * @param {string} workspaceId
 * @param {boolean} [isArchive=false]
 * @returns {string} Ruta del archivo de tareas.
 */
function getTasksPathForWorkspace(workspaceId, isArchive = false) {
    if (workspaceId === 'personal') {
        return isArchive ? '_data/dashboard_tasks_archive.json' : '_data/dashboard_tasks.json';
    }
    return `_data/orgs/${workspaceId}/${isArchive ? 'tasks_archive.json' : 'tasks.json'}`;
}

/**
 * Obtiene la ruta de meta.json de una organización.
 * @param {string} orgId
 * @returns {string}
 */
function getOrgMetaPath(orgId) {
    return `_data/orgs/${orgId}/meta.json`;
}

/**
 * Resuelve la ruta adecuada para escritura de tareas.
 * Si la ruta shardeada ya existe (content !== null), la devuelve y cachea.
 * En caso contrario, cae a la ruta legacy.
 * @param {string} workspaceId
 * @param {boolean} [isArchive=false]
 * @returns {Promise<string>} Ruta final donde escribir.
 */
async function resolveTasksPathForWrite(workspaceId, isArchive = false) {
    if (workspaceId === 'personal') {
        return isArchive ? '_data/dashboard_tasks_archive.json' : '_data/dashboard_tasks.json';
    }
    const cacheKey = `${workspaceId}:${isArchive ? 'archive' : 'active'}`;
    if (_shardedWorkspaceCache.has(cacheKey)) {
        return getTasksPathForWorkspace(workspaceId, isArchive);
    }

    const shardedPath = getTasksPathForWorkspace(workspaceId, isArchive);
    try {
        const res = await fetchFileWithSha(shardedPath, 'json', false);
        if (res.content !== null) {
            _shardedWorkspaceCache.add(cacheKey);
            return shardedPath;
        }
    } catch (e) {
        console.warn(`[SHARDING] Error checking write path for ${shardedPath}:`, e);
    }
    return isArchive ? '_data/dashboard_tasks_archive.json' : '_data/dashboard_tasks.json';
}

/**
 * Lectura dual de tareas con fallback al monolito legacy.
 * @param {string} workspaceId
 * @param {boolean} [isArchive=false]
 * @param {boolean} [forceRemote=false]
 * @returns {Promise<Object>} { content, sha }
 */

const READ_ONLY_EXTERNAL_TASK_WORKSPACES = new Set(['the-machine', 'afaces-music-lab']);
const AFACES_LAB_REPOSITORY = 'hypenosys/afaces_music_forge';

function escapeExternalTaskText(value) {
    return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/[\\\x60*_[\]()#!|]/g, function(character) {
            return '&#' + character.charCodeAt(0) + ';';
        });
}

function getGitHubIssueLabels(issue) {
    return (issue.labels || [])
        .map(function(label) {
            return escapeExternalTaskText(typeof label === 'string' ? label : label && label.name);
        })
        .filter(Boolean);
}

function getGitHubIssuePriority(labels) {
    const normalized = labels.map(function(label) { return String(label).toLowerCase(); });
    if (normalized.some(function(label) { return label.includes('critical'); })) return 'Critical';
    if (normalized.some(function(label) { return label.includes('high'); })) return 'High';
    if (normalized.some(function(label) { return label.includes('low'); })) return 'Low';
    return 'Medium';
}

function getGitHubIssueWorkItems(body) {
    const matches = Array.from(String(body || '').matchAll(/^\s*[-*]\s+\[([ xX])\]\s+(.+?)\s*$/gm));
    return matches.map(function(match, index) {
        const rawText = String(match[2] || '').replace(/\*\*/g, '').trim();
        const codeMatch = rawText.match(/^([A-Za-z][A-Za-z0-9]+-\d+)\s*[—–-]\s*(.+)$/);
        const key = codeMatch ? codeMatch[1] : 'item-' + (index + 1);
        const title = codeMatch ? codeMatch[1] + ' — ' + codeMatch[2] : rawText;
        const compactDescription = rawText.replace(/\s+/g, ' ').trim();
        return {
            key: key,
            title: title,
            description: compactDescription.length > 360
                ? compactDescription.slice(0, 357).trimEnd() + '…'
                : compactDescription,
            done: String(match[1]).toLowerCase() === 'x'
        };
    });
}

function mapGitHubIssueToTask(issue, workspaceId, repository, workItem) {
    const issueNumber = Number(issue.number);
    const body = String(issue.body || '');
    const labels = getGitHubIssueLabels(issue);
    const assignees = (issue.assignees || [])
        .map(function(assignee) { return String(assignee && assignee.login || '').toLowerCase(); })
        .filter(Boolean);
    // Exact issue labels are read-only task routing, never GitHub memberships or role grants.
    if (workspaceId === 'the-machine' && repository.toLowerCase() === 'hypenosys/the_machine') {
        for (const id of ['dot:paco', 'dot:boinabot']) {
            if (labels.includes(id)) assignees.push(id);
        }
    }
    const safeIssueUrl = 'https://github.com/' + repository + '/issues/' + issueNumber;
    const issueIsClosed = String(issue.state || 'open').toLowerCase() === 'closed';
    const hasWorkItem = !!workItem;
    const itemKey = hasWorkItem ? workItem.key : null;
    const taskTitle = hasWorkItem ? workItem.title : (issue.title || ('Issue #' + issueNumber));
    const taskDescription = hasWorkItem ? workItem.description : body;
    const completed = issueIsClosed || (hasWorkItem && workItem.done);

    return {
        id: hasWorkItem ? String(issueNumber) + '-' + itemKey : issueNumber,
        organizationId: workspaceId,
        repository: repository,
        title: escapeExternalTaskText(taskTitle),
        descripcion: escapeExternalTaskText(taskDescription),
        estado: completed ? 'OK' : 'Pending',
        completitud: completed ? 1 : 0,
        prioridad: getGitHubIssuePriority(labels),
        task_type: 'github-issue',
        tema_principal: 'Governance / Evidence',
        milestone: 'Issue #' + issueNumber,
        seccion: 'The Machine · GitHub Issues',
        asignados: Array.from(new Set(assignees)),
        tags: Array.from(new Set(labels.concat(hasWorkItem ? [itemKey] : []))),
        subtasks: [],
        acceptance_criteria: 'La evidencia y el estado canónicos permanecen en GitHub Issue #' + issueNumber + '.',
        external_links: [{ label: 'GitHub Issue #' + issueNumber, url: safeIssueUrl }],
        comments: [],
        change_log: [{
            author_login: 'GitHub',
            timestamp: issue.updated_at || issue.created_at || '',
            field: 'source',
            old_value: null,
            new_value: safeIssueUrl
        }],
        branch: 'master',
        rama: 'master',
        fecha: issue.updated_at ? String(issue.updated_at).slice(0, 10) : null,
        created_at: issue.created_at || null,
        updated_at: issue.updated_at || null,
        executor_proposed: 'human',
        assignee_proposed: 'human',
        source: {
            provider: 'github-issues',
            repository: repository,
            issue_number: issueNumber,
            issue_url: safeIssueUrl,
            issue_item_key: itemKey,
            read_only: true
        }
    };
}

// The LAB prefix and the exact first-line contract identify private Lab issues.
// A routing owner is a dashboard assignment only, never an identity or permission grant.
function readAfacesLabIssue(issue) {
    const id = /^\[(LAB-\d{3})\]\s+(.+)$/.exec(String(issue.title || ''));
    const body = String(issue.body || '');
    const meta = /^<!-- afaces-lab:v1 owner=(axlfc|dot:boinabot|dot:paco) priority=(P[0-3]) milestone=(M[0-8]) -->\r?\n/.exec(body);
    if (!id || !meta) return null;
    const dependencies = /^- Dependencias:\s*(.*)$/m.exec(body)?.[1] || '';
    const sections = body.split(/^## /m).slice(1);
    function section(name) {
        const found = sections.find(part => part.startsWith(name + '\n') || part.startsWith(name + '\r\n'));
        return found ? found.slice(name.length).trim() : '';
    }
    const criteria = section('Criterios de aceptación');
    const objective = section('Objetivo y alcance');
    const reviewer = /^- Revisor:\s*(axlfc|dot:boinabot|dot:paco)\s*$/m.exec(body)?.[1] || '';
    return {
        id: id[1],
        owner: meta[1],
        priority: meta[2],
        milestone: meta[3],
        dependencies: Array.from(new Set(dependencies.match(/\bLAB-\d{3}\b/g) || [])).filter(dep => dep !== id[1]),
        criteria: criteria.trim(),
        objective: objective.trim(),
        reviewer
    };
}

function mapAfacesLabIssue(issue, workspaceId, repository) {
    const meta = readAfacesLabIssue(issue);
    if (!meta || repository.toLowerCase() !== AFACES_LAB_REPOSITORY) return [];
    const task = mapGitHubIssueToTask(issue, workspaceId, repository, null);
    const priorities = { P0: 'Critical', P1: 'High', P2: 'Medium', P3: 'Low' };
    return [{
        ...task,
        id: meta.id,
        descripcion: escapeExternalTaskText(meta.objective || String(issue.body || '')),
        prioridad: priorities[meta.priority],
        milestone: meta.milestone,
        tema_principal: 'AFACES Music Lab',
        seccion: 'AFACES Music Lab · GitHub Issues',
        asignados: [meta.owner],
        tags: Array.from(new Set([...task.tags, meta.id, meta.priority, meta.milestone])),
        acceptance_criteria: escapeExternalTaskText(meta.criteria),
        blocked_by: meta.dependencies,
        blocks: [],
        branch: null,
        rama: null,
        reviewer: meta.reviewer
    }];
}

function mapGitHubIssueToTasks(issue, workspaceId, repository) {
    if (workspaceId === 'afaces-music-lab') return mapAfacesLabIssue(issue, workspaceId, repository);
    const workItems = getGitHubIssueWorkItems(issue.body);
    if (!workItems.length) {
        return [mapGitHubIssueToTask(issue, workspaceId, repository, null)];
    }
    return workItems.map(function(workItem) {
        return mapGitHubIssueToTask(issue, workspaceId, repository, workItem);
    });
}

async function getExternalTaskSource(workspaceId) {
    if (!workspaceId || workspaceId === 'personal') return null;

    const metaRes = await fetchOrgMetaWithDualRead(workspaceId);
    const source = metaRes && metaRes.content && metaRes.content.taskSource;
    if (!source) {
        if (READ_ONLY_EXTERNAL_TASK_WORKSPACES.has(workspaceId)) {
            throw new AtomicWriteNonRetryableError('No se ha podido verificar la fuente canónica de tareas de ' + workspaceId + '.');
        }
        return null;
    }
    if (source.kind !== 'github-issues') {
        throw new AtomicWriteNonRetryableError('Fuente de tareas externa no compatible: ' + String(source.kind || 'desconocida') + '.');
    }

    const repository = String(source.repository || '');
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)) {
        throw new AtomicWriteNonRetryableError('Repositorio de fuente de tareas inválido.');
    }
    if (workspaceId === 'afaces-music-lab' &&
        (repository.toLowerCase() !== AFACES_LAB_REPOSITORY || source.readOnly !== true)) {
        throw new AtomicWriteNonRetryableError('Fuente canónica de AFACES Music Lab inválida.');
    }
    return { kind: source.kind, repository: repository, readOnly: source.readOnly !== false };
}

async function fetchExternalGitHubIssueTasks(workspaceId, source, isArchive) {
    const state = isArchive ? 'closed' : 'open';
    const issues = [];
    // Traverse all issue pages, including pages containing pull requests.
    const isLab = workspaceId === 'afaces-music-lab';
    for (let page = 1; ; page++) {
        const response = await fetch(
            GITHUB_API_BASE + '/repos/' + source.repository + '/issues?state=' + state +
            '&per_page=100&sort=updated&direction=desc' + (page > 1 || isLab ? '&page=' + page : ''),
            { headers: getHeaders() }
        );
        if (!response.ok) {
            throw new AtomicWriteNonRetryableError(
                'No se pudieron cargar las issues de ' + source.repository + ' (HTTP ' + response.status + ').',
                response.status
            );
        }
        const items = await response.json();
        if (!Array.isArray(items)) {
            throw new AtomicWriteNonRetryableError('La respuesta de GitHub Issues no tiene el formato esperado.');
        }
        issues.push(...items);
        if (items.length < 100) break;
        if (page >= 100) throw new AtomicWriteNonRetryableError('Límite de paginación de Issues alcanzado.');
    }

    if (new Set(issues.map(issue=>issue.number)).size !== issues.length)
        throw new AtomicWriteNonRetryableError('Issues repetidas durante la paginación. Actualiza el tablero.');
    const tasks = issues
        .filter(function(issue) {
            return issue && Number.isInteger(Number(issue.number)) && !issue.pull_request;
        })
        .flatMap(function(issue) {
            return mapGitHubIssueToTasks(issue, workspaceId, source.repository);
        });

    if (workspaceId === 'afaces-music-lab') {
        // Reject duplicates instead of displaying ambiguous dependency targets.
        if (new Set(tasks.map(task => task.id)).size !== tasks.length) {
            throw new AtomicWriteNonRetryableError('Identificadores LAB duplicados. Revisar issues canónicas.');
        }
        // Dependency links use stable LAB IDs rather than issue-number ordering.
        for (const task of tasks) {
            task.blocks = tasks.filter(other => other.blocked_by.includes(task.id)).map(other => other.id);
        }
    }

    const mostRecent = tasks.reduce(function(latest, task) {
        return String(task.updated_at || '') > latest ? String(task.updated_at || '') : latest;
    }, '');

    return {
        content: {
            schema_version: '1.2.0',
            organizationId: workspaceId,
            last_updated: mostRecent,
            tasks: tasks,
            source: {
                kind: source.kind,
                repository: source.repository,
                read_only: source.readOnly
            },
            _audit_log: [{
                action: 'sync: proyección de GitHub Issues',
                user: 'GitHub',
                timestamp: mostRecent
            }]
        },
        sha: null,
        readOnly: source.readOnly
    };
}

async function assertTaskWorkspaceWritable(workspaceId) {
    const source = await getExternalTaskSource(workspaceId);
    if (source && source.readOnly) {
        throw new AtomicWriteNonRetryableError(
            'Este workspace se sincroniza desde GitHub Issues y es de solo lectura aquí. Actualiza la issue canónica en ' + source.repository + '.'
        );
    }
}

 
// Narrow write exception: only the two routing labels on a canonical THE MACHINE issue.
async function setTheMachineIssueDots(issueNumber, previousDotIds, selectedDotIds) {
    const allowed = ['dot:paco', 'dot:boinabot'];
    const validSelection = ids => Array.isArray(ids) && ids.every(id => allowed.includes(id));
    if (getActiveWorkspace() !== 'the-machine'
        || !Number.isSafeInteger(issueNumber) || issueNumber <= 0
        || !validSelection(previousDotIds) || !validSelection(selectedDotIds)) {
        throw new Error('Selección de Dots inválida para THE MACHINE.');
    }
    const source = await getExternalTaskSource('the-machine');
    if (!source?.readOnly || source.repository !== 'hypenosys/the_machine') {
        throw new Error('No se pudo verificar el repositorio canónico de THE MACHINE.');
    }
    if (!getAuthToken()) throw new Error('Se requiere una sesión de GitHub con permiso para etiquetar Issues.');
    const issueUrl = GITHUB_API_BASE + '/repos/hypenosys/the_machine/issues/' + issueNumber;
    const headers = { ...getHeaders(), 'Content-Type': 'application/json' };
    const issueResponse = await fetch(issueUrl, { headers });
    if (!issueResponse.ok) throw new Error('No se pudo leer el Issue (HTTP ' + issueResponse.status + ').');
    const issue = await issueResponse.json();
    if (issue.pull_request || issue.state !== 'open' || issue.number !== issueNumber) {
        throw new Error('Solo se pueden etiquetar Issues abiertos de THE MACHINE.');
    }

    const current = getGitHubIssueLabels(issue);
    const add = allowed.filter(id => selectedDotIds.includes(id) && !previousDotIds.includes(id) && !current.includes(id));
    const remove = allowed.filter(id => previousDotIds.includes(id) && !selectedDotIds.includes(id) && current.includes(id));
    if (add.length) {
        const response = await fetch(issueUrl + '/labels', {
            method: 'POST', headers, body: JSON.stringify({ labels: add })
        });
        if (!response.ok) throw new Error('GitHub no permitió añadir etiquetas (HTTP ' + response.status + ').');
    }
    for (const id of remove) {
        const response = await fetch(issueUrl + '/labels/' + encodeURIComponent(id), { method: 'DELETE', headers });
        if (!response.ok && response.status !== 404) {
            throw new Error('No se pudo quitar ' + id + ' (HTTP ' + response.status + '). Revisa el Issue antes de reintentar.');
        }
    }
}

async function fetchTasksWithDualRead(workspaceId = getActiveWorkspace(), isArchive = false, forceRemote = false) {
    if (workspaceId === 'personal') {
        const legacyPath = isArchive ? '_data/dashboard_tasks_archive.json' : '_data/dashboard_tasks.json';
        return await fetchFileWithSha(legacyPath, 'json', forceRemote);
    }

    const externalSource = await getExternalTaskSource(workspaceId);
    if (externalSource) {
        return await fetchExternalGitHubIssueTasks(workspaceId, externalSource, isArchive);
    }

    const shardedPath = getTasksPathForWorkspace(workspaceId, isArchive);
    try {
        const shardedRes = await fetchFileWithSha(shardedPath, 'json', forceRemote);
        if (shardedRes.content !== null) {
            _shardedWorkspaceCache.add(workspaceId + ':' + (isArchive ? 'archive' : 'active'));
            return shardedRes;
        }
    } catch (e) {
        console.warn('[SHARDING] Dual read fallback for ' + workspaceId + ' (' + shardedPath + '):', e);
    }

    const legacyPath = isArchive ? '_data/dashboard_tasks_archive.json' : '_data/dashboard_tasks.json';
    const legacyRes = await fetchFileWithSha(legacyPath, 'json', forceRemote);
    if (legacyRes.content && Array.isArray(legacyRes.content.tasks)) {
        const filteredTasks = legacyRes.content.tasks.filter(function(task) {
            const taskOrg = task.organizationId || 'hypenosys';
            return taskOrg === workspaceId;
        });
        return {
            ...legacyRes,
            content: {
                ...legacyRes.content,
                tasks: filteredTasks
            }
        };
    }
    return legacyRes;
}
/**
 * Lectura dual de metadatos de organización con fallback a organizations.json.
 * @param {string} orgId
 * @returns {Promise<Object>} { content, sha }
 */
async function fetchOrgMetaWithDualRead(orgId) {
    if (!orgId || orgId === 'personal') {
        return { content: null, sha: null };
    }
    const metaPath = getOrgMetaPath(orgId);
    try {
        const metaRes = await fetchFileWithSha(metaPath, 'json', false);
        if (metaRes.content !== null) {
            return metaRes;
        }
    } catch (e) {
        console.warn(`[SHARDING] Dual read fallback for meta ${orgId}:`, e);
    }

    // Fallback a _data/organizations.json
    try {
        const orgsRes = await fetchFileWithSha('_data/organizations.json', 'json', false);
        if (orgsRes.content && Array.isArray(orgsRes.content.organizations)) {
            const org = orgsRes.content.organizations.find(o => o.id === orgId);
            if (org) {
                const members = (org.members || []).map(m => {
                    if (typeof m === 'string') {
                        return { handle: m, teams: [], roles: [] };
                    }
                    return m;
                });
                return {
                    content: {
                        id: org.id,
                        name: org.name,
                        createdBy: org.createdBy,
                        createdAt: org.createdAt,
                        isDefault: !!org.isDefault,
                        members: members
                    },
                    sha: null
                };
            }
        }
    } catch (e) {
        console.error(`[SHARDING] Failed to construct org meta for ${orgId}:`, e);
    }
    return { content: null, sha: null };
}

// ─── OPERACIONES DE LECTURA ─────────────────────────────────────

/**
 * Custom Error classes to avoid programming/validation errors from being retried.
 */
class AtomicWriteValidationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'AtomicWriteValidationError';
    }
}

class AtomicWriteNonRetryableError extends Error {
    constructor(message, status = null) {
        super(message);
        this.name = 'AtomicWriteNonRetryableError';
        this.status = status;
    }
}

/**
 * Recupera un archivo del repositorio con su SHA actual.
 * @param {string} filePath Ruta del archivo en el repositorio.
 * @param {string} contentType 'json' o 'text'
 * @returns {Promise<Object>} { content: Object|string|null, sha: string|null }.
 */
async function fetchFileWithSha(filePath, contentType = 'json', forceRemote = false) {
    const ws = localStorage.getItem('hy_active_workspace') || 'hypenosys';
    if (ws === 'personal' && !forceRemote) {
        const username = (_currentUser && _currentUser.login) ? _currentUser.login.toLowerCase() : 'guest';
        const keyMap = {
            '_data/dashboard_tasks.json': `hypenosys_personal_kanban_tasks_${username}`,
            '_data/dashboard_tasks_archive.json': `hypenosys_personal_kanban_archive_${username}`,
            '_data/studio_stats.json': `hypenosys_personal_kanban_stats_${username}`,
            '_data/studio_budget.json': `hypenosys_personal_kanban_budget_${username}`
        };
        const localKey = keyMap[filePath];
        if (localKey) {
            const dataStr = localStorage.getItem(localKey);
            if (dataStr) {
                try {
                    const content = contentType === 'json' ? JSON.parse(dataStr) : dataStr;
                    return { content, sha: 'local-personal-sha' };
                } catch (e) {
                    console.error('[LOCAL-PERSONAL] Failed to parse JSON:', e);
                }
            }
            // Retornar estructuras por defecto para el espacio personal
            let defaultContent = null;
            if (contentType === 'json') {
                if (filePath.endsWith('dashboard_tasks.json') || filePath.endsWith('dashboard_tasks_archive.json')) {
                    defaultContent = { tasks: [], _audit_log: [], schema_version: '1.2.0' };
                } else if (filePath.endsWith('studio_stats.json')) {
                    defaultContent = { schema_version: '1.1.0', computed_at: '', global: {}, members: {}, group: {} };
                } else if (filePath.endsWith('studio_budget.json')) {
                    defaultContent = { monthly_records: [], burnout: { current_milestone: 'M1', milestones: [{ id: 'M1', date_start: '2025-01-01', date_end: '2025-02-15' }] } };
                }
            }
            return { content: defaultContent, sha: 'local-personal-sha' };
        }
    }

    const url = `${GITHUB_API_BASE}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${filePath}?ref=${DATA_BRANCH}&t=${Date.now()}`;
    const response = await fetch(url, {
        headers: getHeaders()
    });
    if (!response.ok) {
        if (response.status === 404) {
            return { content: null, sha: null };
        }
        // Handle explicit auth/permissions and non-retryable issues
        let errData = {};
        try { errData = await response.json(); } catch(e) {}
        const msg = errData.message || `HTTP ${response.status}`;
        if (response.status === 401 || response.status === 403 || response.status === 400) {
            throw new AtomicWriteNonRetryableError(`Error leyendo ${filePath}: ${msg}`, response.status);
        }
        throw new Error(`Error leyendo ${filePath}: ${msg}`);
    }
    const data = await response.json();
    const decoded = decodeURIComponent(escape(atob(data.content.replace(/\n/g, ''))));

    let content = decoded;
    if (contentType === 'json') {
        try {
            content = JSON.parse(decoded);
        } catch (e) {
            throw new AtomicWriteNonRetryableError(`[AtomicWrite] JSON malformado en ${filePath}: ${e.message}`);
        }
    }
    return { content, sha: data.sha };
}

/**
 * Recupera un archivo raw (legacy compatibility).
 * @param {string} filePath Ruta del archivo.
 * @returns {Promise<Object>} Datos crudos del archivo.
 */
async function getFile(filePath) {
    const url = `${GITHUB_API_BASE}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${filePath}?ref=${DATA_BRANCH}&t=${Date.now()}`;
    const response = await fetch(url, {
        headers: getHeaders()
    });
    if (!response.ok) {
        const err = await response.json();
        throw new Error(`getFile error ${filePath}: ${err.message}`);
    }
    return await response.json();
}

// ─── OPERACIONES DE ESCRITURA ───────────────────────────────────

/**
 * Sube o actualiza el contenido de un archivo en GitHub.
 * @param {string} filePath Ruta del archivo.
 * @param {string} sha SHA del archivo actual (necesario para actualizaciones).
 * @param {Object|string} newContent Nuevo contenido del archivo.
 * @param {string} commitMessage Mensaje del commit.
 * @param {string} contentType 'json' o 'text'
 * @returns {Promise<Object>} Resultado de la operación { ok: boolean, status: number, data: Object, retryAfter: number|null }.
 */
async function putFileContent(filePath, sha, newContent, commitMessage, contentType = 'json', forceRemote = false) {
    const ws = localStorage.getItem('hy_active_workspace') || 'hypenosys';
    if (ws === 'personal' && !forceRemote) {
        const username = (_currentUser && _currentUser.login) ? _currentUser.login.toLowerCase() : 'guest';
        const keyMap = {
            '_data/dashboard_tasks.json': `hypenosys_personal_kanban_tasks_${username}`,
            '_data/dashboard_tasks_archive.json': `hypenosys_personal_kanban_archive_${username}`,
            '_data/studio_stats.json': `hypenosys_personal_kanban_stats_${username}`,
            '_data/studio_budget.json': `hypenosys_personal_kanban_budget_${username}`
        };
        const localKey = keyMap[filePath];
        if (localKey) {
            const dataStr = contentType === 'json' ? JSON.stringify(newContent, null, 2) : String(newContent);
            localStorage.setItem(localKey, dataStr);
            return {
                ok: true,
                status: 200,
                data: { message: "Saved locally" },
                retryAfter: null
            };
        }
    }

    const url = `${GITHUB_API_BASE}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${filePath}`;

    let contentString;
    if (contentType === 'json') {
        try {
            contentString = JSON.stringify(newContent, null, 2);
        } catch (e) {
            throw new AtomicWriteNonRetryableError(`[AtomicWrite] Fallo de serialización JSON: ${e.message}`);
        }
    } else {
        contentString = String(newContent);
    }

    const payloadObj = {
        message: commitMessage,
        content: btoa(unescape(encodeURIComponent(contentString))),
        branch: DATA_BRANCH
    };
    if (sha !== null && sha !== undefined) {
        payloadObj.sha = sha;
    }

    const body = JSON.stringify(payloadObj);
    const response = await fetch(url, {
        method: 'PUT',
        headers: {
            ...getHeaders(),
            'Content-Type': 'application/json'
        },
        body
    });

    let retryAfter = null;
    const retryAfterHeader = response.headers.get('Retry-After');
    if (retryAfterHeader) {
        const parsed = parseInt(retryAfterHeader, 10);
        if (!isNaN(parsed)) {
            retryAfter = parsed;
        } else {
            // Parse as HTTP date
            const dateMs = Date.parse(retryAfterHeader);
            if (!isNaN(dateMs)) {
                retryAfter = Math.max(1, Math.ceil((dateMs - Date.now()) / 1000));
            }
        }
    }

    let resData = {};
    try {
        resData = await response.json();
    } catch(e) {}

    return {
        ok: response.ok,
        status: response.status,
        data: resData,
        retryAfter
    };
}

/**
 * Actualiza un archivo directamente (sin wrapper atómico).
 */
async function updateFile(filePath, contentString, commitMessage, sha) {
    const url = `${GITHUB_API_BASE}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${filePath}`;
    const payloadObj = {
        message: commitMessage,
        content: btoa(unescape(encodeURIComponent(contentString))),
        branch: DATA_BRANCH
    };
    if (sha !== null && sha !== undefined) {
        payloadObj.sha = sha;
    }

    const body = JSON.stringify(payloadObj);
    const response = await fetch(url, {
        method: 'PUT',
        headers: {
            ...getHeaders(),
            'Content-Type': 'application/json'
        },
        body
    });
    if (!response.ok) {
        const err = await response.json();
        throw new Error(`updateFile error ${filePath}: ${err.message}`);
    }
    return await response.json();
}

/**
 * Elimina un archivo del repositorio.
 * @param {string} filePath Ruta del archivo.
 * @param {string} sha SHA del archivo.
 * @param {string} commitMessage Mensaje del commit.
 */
async function deleteFile(filePath, sha, commitMessage) {
    const url = `${GITHUB_API_BASE}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${filePath}`;
    const payloadObj = {
        message: commitMessage,
        branch: DATA_BRANCH
    };
    if (sha !== null && sha !== undefined) {
        payloadObj.sha = sha;
    }

    const body = JSON.stringify(payloadObj);
    const response = await fetch(url, {
        method: 'DELETE',
        headers: {
            ...getHeaders(),
            'Content-Type': 'application/json'
        },
        body
    });
    return { ok: response.ok, status: response.status, data: await response.json() };
}

// ─── ESTRATEGIAS DE MEZCLA (MERGE) ──────────────────────────────

/**
 * Mezcla dos arrays de tareas basándose en el ID y la fecha de actualización.
 */
function mergeTaskArrays(localTasks, remoteTasks) {
    const remoteMap = new Map(remoteTasks.map(t => [String(t.id), t]));
    const localMap = new Map(localTasks.map(t => [String(t.id), t]));
    const merged = [];

    for (const [id, remoteTask] of remoteMap) {
        const localTask = localMap.get(String(id));
        if (!localTask) {
            merged.push(remoteTask);
        } else {
            const remoteTime = new Date(remoteTask.fecha || 0).getTime();
            const localTime = new Date(localTask.fecha || 0).getTime();
            merged.push(localTime > remoteTime ? localTask : remoteTask);
        }
    }

    for (const [id, localTask] of localMap) {
        if (!remoteMap.has(id)) {
            merged.push(localTask);
        }
    }

    return merged.sort((a, b) => a.id - b.id);
}

/**
 * Mezcla objetos de presupuesto.
 */
function mergeBudgetObjects(localBudget, remoteBudget) {
    const merged = { ...remoteBudget };
    const maxLen = Math.max(
        (localBudget.monthly_records || []).length,
        (remoteBudget.monthly_records || []).length
    );
    merged.monthly_records = [];
    for (let i = 0; i < maxLen; i++) {
        const local = (localBudget.monthly_records || [])[i];
        const remote = (remoteBudget.monthly_records || [])[i];
        if (!remote && local) merged.monthly_records.push(local);
        else if (!local && remote) merged.monthly_records.push(remote);
        else if (local && remote) merged.monthly_records.push({ ...remote, ...local });
    }
    if ((localBudget.burnout?.milestones?.length || 0) > (remoteBudget.burnout?.milestones?.length || 0)) {
        merged.burnout = localBudget.burnout;
    }
    return merged;
}

// ─── WRAPPER DE TRANSACCIÓN ATÓMICA ────────────────────────────

const MAX_RETRIES = 4;

/**
 * Helper to check if a value is a plain JSON object.
 */
function isPlainObject(value) {
    return value !== null
        && typeof value === 'object'
        && !Array.isArray(value);
}

/**
 * Realiza una escritura atómica en un archivo JSON o de texto, manejando conflictos 409 mediante reintentos,
 * idempotencia y estrategias de mezcla opcionales.
 *
 * Soporta dos firmas:
 * - Legacy: atomicWrite(filePath, mutatorFn, commitMessage, mergeStrategyFn)
 * - Nueva:  atomicWrite(filePath, mutatorFn, commitMessage, options)
 *
 * @param {string} filePath Ruta del archivo.
 * @param {Function} mutatorFn Función que recibe el contenido actual y devuelve el nuevo contenido (o un objeto { content, changed }).
 * @param {string} commitMessage Mensaje del commit.
 * @param {Function|Object} [optionsOrMergeStrategy] Estrategia de mezcla legacy o configuración avanzada.
 */
async function atomicWrite(filePath, mutatorFn, commitMessage, optionsOrMergeStrategy) {
    // 1. Validaciones inmediatas antes de cualquier petición o bucle de reintento
    if (typeof filePath !== 'string' || filePath.trim() === '') {
        throw new AtomicWriteValidationError('[AtomicWrite] Invalid filePath: expected non-empty string.');
    }
    if (typeof mutatorFn !== 'function') {
        throw new AtomicWriteValidationError(`[AtomicWrite] Invalid mutator for ${filePath}: expected function, received ${typeof mutatorFn}`);
    }
    if (typeof commitMessage !== 'string' || commitMessage.trim() === '') {
        throw new AtomicWriteValidationError(`[AtomicWrite] Invalid commitMessage for ${filePath}: expected non-empty string.`);
    }

    // Normalizar opciones
    let options = {
        mergeStrategy: null,
        recomputeStats: false,
        contentType: 'json',
        audit: true,
        createIfMissing: false,
        initialContent: null,
        forceRemote: false
    };

    if (typeof optionsOrMergeStrategy === 'function') {
        options.mergeStrategy = optionsOrMergeStrategy;
    } else if (isPlainObject(optionsOrMergeStrategy)) {
        options = { ...options, ...optionsOrMergeStrategy };
    } else if (optionsOrMergeStrategy !== undefined && optionsOrMergeStrategy !== null) {
        throw new AtomicWriteValidationError(`[AtomicWrite] Invalid fourth argument for ${filePath}: expected function or options object.`);
    }

    if (options.contentType !== 'json' && options.contentType !== 'text') {
        throw new AtomicWriteValidationError(`[AtomicWrite] Invalid contentType: expected 'json' or 'text', received '${options.contentType}'.`);
    }

    // default file setup for specific files
    if (options.initialContent === null) {
        if (filePath.endsWith('dashboard_tasks.json') || filePath.endsWith('dashboard_tasks_archive.json')) {
            options.createIfMissing = true;
            options.initialContent = { tasks: [], _audit_log: [], schema_version: '1.2.0' };
        } else if (filePath.endsWith('studio_stats.json')) {
            options.createIfMissing = true;
            options.initialContent = { schema_version: '1.1.0', computed_at: '', global: {}, members: {}, group: {} };
        } else if (filePath.endsWith('jules_panel_state.json')) {
            options.createIfMissing = true;
            options.initialContent = { archive: {}, last_updated: '' };
        }
    }

    let attempt = 0;
    let lastError = null;

    while (attempt < MAX_RETRIES) {
        attempt++;
        try {
            // Leer el archivo de GitHub con el tipo de contenido indicado
            let { content: remoteContent, sha: remoteSha } = await fetchFileWithSha(filePath, options.contentType, options.forceRemote);

            // Manejo de archivo inexistente
            if (remoteContent === null) {
                if (options.createIfMissing) {
                    console.warn(`[AtomicWrite] File ${filePath} not found. Initializing with provided default structure.`);
                    remoteContent = options.initialContent;
                } else {
                    throw new AtomicWriteNonRetryableError(`[AtomicWrite] File ${filePath} not found and creation is disabled.`, 404);
                }
            }

            // Ejecutar el mutador
            let mutatorResult;
            try {
                mutatorResult = await mutatorFn(remoteContent);
            } catch (e) {
                throw new AtomicWriteNonRetryableError(`[AtomicWrite] Mutator threw an error on ${filePath}: ${e.message}`);
            }

            // Desestructurar resultado del mutador (soportando { content, changed } o retorno directo legacy)
            let newContent;
            let changed = true; // Por compatibilidad legacy

            if (isPlainObject(mutatorResult) && mutatorResult.hasOwnProperty('content') && mutatorResult.hasOwnProperty('changed')) {
                newContent = mutatorResult.content;
                changed = mutatorResult.changed;
            } else {
                newContent = mutatorResult;
            }

            // Validar el resultado del mutador
            if (newContent === null || newContent === undefined) {
                throw new AtomicWriteNonRetryableError(`[AtomicWrite] Mutator returned null or undefined for ${filePath}.`);
            }

            if (options.contentType === 'json') {
                if (typeof newContent !== 'object') {
                    throw new AtomicWriteNonRetryableError(`[AtomicWrite] Invalid mutator output type for JSON contentType: expected object/array, received ${typeof newContent}.`);
                }
            } else {
                if (typeof newContent !== 'string') {
                    throw new AtomicWriteNonRetryableError(`[AtomicWrite] Invalid mutator output type for text contentType: expected string, received ${typeof newContent}.`);
                }
            }

            // Comportamiento para NO-OP (changed === false)
            if (!changed) {
                console.log(`[AtomicWrite] Mutation detected as no-op for ${filePath}. Skipping persist.`);
                return { success: true, changed: false, content: remoteContent };
            }

            // Aplicar auditoría e indicators de actualización solo si corresponde
            if (options.contentType === 'json' && isPlainObject(newContent)) {
                if (options.audit) {
                    if (newContent.last_updated !== undefined || filePath.includes('dashboard_tasks')) {
                        newContent.last_updated = new Date().toISOString();
                    }
                    if (!newContent._audit_log) newContent._audit_log = [];
                    newContent._audit_log.unshift({
                        action: commitMessage,
                        user: _currentUser?.login || 'Sistema',
                        timestamp: new Date().toISOString()
                    });
                    if (newContent._audit_log.length > 500) newContent._audit_log.pop();
                }
            }

            // Realizar escritura
            const result = await putFileContent(filePath, remoteSha, newContent, commitMessage, options.contentType, options.forceRemote);

            if (result.ok) {
                // Ejecutar efectos secundarios explícitamente solicitados
                if (options.recomputeStats) {
                    await recomputeAndSaveStats(newContent);
                }

                // Broadcast update to other tabs
                broadcastUpdate(filePath);

                return { success: true, changed: true, content: newContent };
            }

            // Manejar conflictos 409
            if (result.status === 409) {
                console.warn(`[AtomicWrite] Conflicto detectado en ${filePath} (intento ${attempt}/${MAX_RETRIES}). Re-intentando con fresh remote...`);
                // En conflictos 409, volvemos a leer freshRemote y freshSha
                const { content: freshRemote, sha: freshSha } = await fetchFileWithSha(filePath, options.contentType, options.forceRemote);

                let merged;
                if (options.mergeStrategy) {
                    merged = options.mergeStrategy(newContent, freshRemote);
                } else {
                    // Para migraciones y escrituras JSON comunes, re-ejecutamos el mutador sobre el fresh content remoto
                    let retryMutatorResult;
                    try {
                        retryMutatorResult = await mutatorFn(freshRemote);
                    } catch (e) {
                        throw new AtomicWriteNonRetryableError(`[AtomicWrite] Mutator threw an error on merge retry: ${e.message}`);
                    }

                    let retryNewContent;
                    let retryChanged = true;
                    if (isPlainObject(retryMutatorResult) && retryMutatorResult.hasOwnProperty('content') && retryMutatorResult.hasOwnProperty('changed')) {
                        retryNewContent = retryMutatorResult.content;
                        retryChanged = retryMutatorResult.changed;
                    } else {
                        retryNewContent = retryMutatorResult;
                    }

                    if (!retryChanged) {
                        console.log(`[AtomicWrite] Merge mutation evaluated as no-op on fresh remote content for ${filePath}. Skipping persist.`);
                        return { success: true, changed: false, content: freshRemote };
                    }
                    merged = retryNewContent;
                }

                // Escribir el merged content usando freshSha
                const retryResult = await putFileContent(filePath, freshSha, merged, `${commitMessage} [merge-retry-${attempt}]`, options.contentType, options.forceRemote);
                if (retryResult.ok) {
                    if (options.recomputeStats) {
                        await recomputeAndSaveStats(merged);
                    }
                    broadcastUpdate(filePath);
                    return { success: true, changed: true, content: merged };
                }
                lastError = `HTTP ${retryResult.status} en reintento`;
                continue;
            }

            // Clasificación de errores no reintentables basados en el código HTTP
            if (result.status === 400 || result.status === 401 || result.status === 403 || result.status === 404) {
                throw new AtomicWriteNonRetryableError(`Error no recuperable escribiendo ${filePath}: HTTP ${result.status} — ${JSON.stringify(result.data)}`, result.status);
            }

            throw new Error(`Error inesperado escribiendo ${filePath}: HTTP ${result.status} — ${JSON.stringify(result.data)}`);

        } catch (err) {
            // Si el error es de validación o no recuperable de forma explícita, abortar inmediatamente
            if (err instanceof AtomicWriteValidationError || err instanceof AtomicWriteNonRetryableError) {
                throw err;
            }

            lastError = err.message;
            console.error(`[AtomicWrite] Intento ${attempt}/${MAX_RETRIES} fallido para ${filePath}. Error: ${lastError}`);

            if (attempt < MAX_RETRIES) {
                // Backoff exponencial para fallos temporales
                const delay = 500 * Math.pow(2, attempt - 1);
                await new Promise(res => setTimeout(res, delay));
                continue;
            }
        }
    }
    throw new Error(`[AtomicWrite] Fallo permanente en ${filePath} después de ${MAX_RETRIES} intentos. Último error: ${lastError}`);
}

// ─── RECALCULAR ESTADÍSTICAS ───────────────────────────────────

/**
 * Recalcula y guarda el archivo studio_stats.json basado en el estado actual de las tareas.
 * @param {Object} tasksData Objeto de datos de tareas.
 */
async function recomputeAndSaveStats(tasksData) {
    const activeTasks = (tasksData && tasksData.tasks) || [];
    let archivedTasks = [];
    try {
        const archiveRes = await window.githubApi.fetchFileWithSha('_data/dashboard_tasks_archive.json');
        archivedTasks = archiveRes.content.tasks || [];
    } catch (e) {
        console.warn('[STATS] Could not fetch archived tasks for computation:', e);
    }

    const allTasks = [...activeTasks, ...archivedTasks];
    const members = ['Axel', 'Alex', 'Dídac', 'Javi', 'Mitxel'];
    const memberMapping = {
        'axlfc': 'Axel',
        'topperh4rley': 'Alex',
        'javi26031994-a11y': 'Javi',
        'dkdidac-design': 'Dídac',
        'mitxel2022': 'Mitxel'
    };

    let currentMilestone = 'M1';
    try {
        const budgetRes = await window.githubApi.fetchFileWithSha('_data/studio_budget.json');
        currentMilestone = budgetRes.content.burnout?.current_milestone || 'M1';
    } catch (e) {
        console.warn('[STATS] Could not fetch budget for current milestone:', e);
    }

    const layerA = computeLayerA(allTasks, members, memberMapping, currentMilestone);
    const layerB = computeLayerB(allTasks, members, memberMapping, currentMilestone);

    const statsContent = {
        schema_version: '1.1.0',
        computed_at: new Date().toISOString(),
        last_computed_milestone: currentMilestone,
        global: {
            total_tasks: activeTasks.filter(t => t.estado !== 'Obsolete').length,
            total_ok: activeTasks.filter(t => t.estado === 'OK').length,
            total_ko: activeTasks.filter(t => t.estado === 'KO').length,
            total_uncertain: activeTasks.filter(t => ['?', 'In Review'].includes(t.estado)).length,
            total_obsolete: activeTasks.filter(t => t.estado === 'Obsolete').length,
            fixed_found_ratio: parseFloat(computeFixedFoundRatio(activeTasks).toFixed(4)),
            verified_ratio: activeTasks.length > 0 ? parseFloat((activeTasks.filter(t => t.estado === 'OK').length / activeTasks.length).toFixed(4)) : 0
        },
        group: layerB,
        members: layerA
    };

    try {
        const oldStatsRes = await window.githubApi.fetchFileWithSha('_data/studio_stats.json');
        const oldStats = oldStatsRes.content;

        statsContent.hall_of_fame = oldStats.hall_of_fame || { current_milestone: {}, archive: [] };

        if (oldStats.last_computed_milestone && oldStats.last_computed_milestone !== currentMilestone) {
            console.log(`[STATS] Milestone changed from ${oldStats.last_computed_milestone} to ${currentMilestone}. Archiving HOF.`);

            const archiveEntry = {
                milestone: oldStats.last_computed_milestone,
                archived_at: new Date().toISOString(),
                winners: statsContent.hall_of_fame.current_milestone.winners || {},
                leaderboard: statsContent.hall_of_fame.current_milestone.leaderboard || {}
            };

            if (!statsContent.hall_of_fame.archive) statsContent.hall_of_fame.archive = [];
            statsContent.hall_of_fame.archive.push(archiveEntry);

            statsContent.hall_of_fame.current_milestone = {
                winners: layerB.hall_of_fame_winners,
                leaderboard: layerB.leaderboard
            };
        } else {
            statsContent.hall_of_fame.current_milestone = {
                winners: layerB.hall_of_fame_winners,
                leaderboard: layerB.leaderboard
            };
        }
    } catch (e) {
        console.warn('[STATS] Could not process milestone reset logic:', e);
        statsContent.hall_of_fame = {
            current_milestone: {
                winners: layerB.hall_of_fame_winners,
                leaderboard: layerB.leaderboard
            },
            archive: []
        };
    }

    await atomicWrite(
        '_data/studio_stats.json',
        () => statsContent,
        'chore: recalcular studio_stats.json (Layer A & B)',
        null
    );
}

// ─── IMPLEMENTACIÓN DE FÓRMULAS ────────────────────────────────

function computeFixedFoundRatio(tasks) {
    const found = tasks.filter(t => t.detectado_por !== null && t.detectado_por !== "Unassigned").length;
    const fixed = tasks.filter(t => t.estado === "OK").length;
    return found > 0 ? fixed / found : 0;
}

function computeTasksPerHour(milestoneTasks, hoursTotal) {
    return hoursTotal > 0 ? milestoneTasks / hoursTotal : 0;
}

function computeQASolvedPct(tasks, milestoneId) {
    const milTasks = tasks.filter(t => t.milestone === milestoneId);
    const solved = milTasks.filter(t => t.estado === "OK").length;
    return milTasks.length > 0 ? solved / milTasks.length : 0;
}

function computeErrorRate(tasksCheckedRatio) {
    return 1 - tasksCheckedRatio;
}

function computeBurnoutIndex(tasks, currentMilestoneId, milestoneStartDate, milestoneEndDate) {
    const today = new Date();
    const start = new Date(milestoneStartDate);
    const end = new Date(milestoneEndDate);
    const totalDays = Math.max(1, (end - start) / 86400000);
    const elapsedDays = Math.max(0, (today - start) / 86400000);
    const timePressure = Math.min(1.0, elapsedDays / totalDays);

    const milTasks = tasks.filter(t => t.milestone === currentMilestoneId && t.estado !== "Obsolete" && t.estado !== "OK");
    const totalActive = milTasks.length;
    const critPending = milTasks.filter(t => t.prioridad === "Critical").length;
    const majPending = milTasks.filter(t => t.prioridad === "Major").length;

    const weightedStress = (critPending * 3 + majPending * 2);
    const maxStress = totalActive * 3;
    const stressRatio = maxStress > 0 ? weightedStress / maxStress : 0;

    return Math.min(1.0, stressRatio * (0.4 + timePressure * 0.6));
}

function roleMonthlyTotal(role) {
    return role.hourly_rate * role.monthly_hours;
}

function totalMonthlyExpenses(budgetData, monthIndex) {
    let total = 0;
    for (const cat of budgetData.categories) {
        if (cat.roles) {
            for (const role of cat.roles) {
                total += roleMonthlyTotal(role);
            }
        }
        if (cat.entries) {
            for (const entry of cat.entries) {
                total += entry.cost_monthly || 0;
            }
        }
    }
    return total;
}

function cumulativeProfitLoss(budgetData, upToMonthIndex) {
    let cumulative = 0;
    for (let i = 0; i <= upToMonthIndex; i++) {
        const income = budgetData.monthly_records[i]?.income || 0;
        const expenses = totalMonthlyExpenses(budgetData, i);
        cumulative += income - expenses;
    }
    return cumulative;
}

function salesNeededBreakEven(totalCost, productPrice) {
    return productPrice > 0 ? Math.ceil(totalCost / productPrice) : Infinity;
}

// ─── API PÚBLICA DE TAREAS ────────────────────────────────────

/**
 * Crea una nueva tarea en el sistema.
 */
async function createTask(taskObject) {
    const activeWs = getActiveWorkspace();
    const targetOrg = taskObject.organizationId || activeWs;
    if (!taskObject.organizationId) {
        taskObject.organizationId = targetOrg;
    }
    await assertTaskWorkspaceWritable(targetOrg);
    const writePath = await resolveTasksPathForWrite(targetOrg, false);

    return atomicWrite(writePath, (db) => {
        const maxId = (db.tasks || []).reduce((m, t) => Math.max(m, t.id || 0), 0);
        taskObject.id = maxId + 1;
        if (!db.tasks) db.tasks = [];
        db.tasks.push(taskObject);
        db.last_updated_by = taskObject.detectado_por || 'Sistema';
        return db;
    }, `feat: nueva tarea #${Date.now()} añadida`, {
        mergeStrategy: (local, remote) => {
            local.tasks = mergeTaskArrays(local.tasks || [], remote.tasks || []);
            return local;
        },
        recomputeStats: true
    });
}

/**
 * Actualiza una tarea existente.
 */
async function updateTask(taskId, taskDelta) {
    const isRemote = String(taskId).startsWith('remote-');
    const cleanId = isRemote ? taskId.substring(7) : taskId;
    const activeWs = getActiveWorkspace();
    await assertTaskWorkspaceWritable(activeWs);
    const writePath = await resolveTasksPathForWrite(activeWs, false);

    return atomicWrite(writePath, (db) => {
        const tasks = db.tasks || [];
        const taskIndex = tasks.findIndex(t => String(t.id) === String(cleanId));
        if (taskIndex === -1) throw new Error(`Tarea #${cleanId} no encontrada.`);
        tasks[taskIndex] = { ...tasks[taskIndex], ...taskDelta };
        db.last_updated_by = _currentUser?.login || 'Sistema';
        return db;
    }, `chore: actualizar tarea #${cleanId}`, {
        mergeStrategy: (local, remote) => {
            local.tasks = mergeTaskArrays(local.tasks || [], remote.tasks || []);
            return local;
        },
        recomputeStats: true,
        forceRemote: isRemote
    });
}

/**
 * Actualiza el estado de una tarea.
 */
async function updateTaskStatus(taskId, newEstado, resolverHandle, testerHandle) {
    const isRemote = String(taskId).startsWith('remote-');
    const cleanId = isRemote ? taskId.substring(7) : taskId;
    const activeWs = getActiveWorkspace();
    await assertTaskWorkspaceWritable(activeWs);
    const writePath = await resolveTasksPathForWrite(activeWs, false);

    return atomicWrite(writePath, (db) => {
        const tasks = db.tasks || [];
        const task = tasks.find(t => String(t.id) === String(cleanId));
        if (!task) throw new Error(`Tarea #${cleanId} no encontrada en la base de datos.`);
        task.estado = newEstado;
        if (resolverHandle) task.resuelto_por = resolverHandle;
        if (testerHandle) task.detectado_por = testerHandle;
        db.last_updated_by = resolverHandle || testerHandle || 'Sistema';
        return db;
    }, `chore: actualizar estado tarea #${cleanId} → ${newEstado}`, {
        mergeStrategy: (local, remote) => {
            local.tasks = mergeTaskArrays(local.tasks || [], remote.tasks || []);
            return local;
        },
        recomputeStats: true,
        forceRemote: isRemote
    });
}

/**
 * Archiva una tarea (la mueve de activos a archivo).
 */
async function archiveTask(taskId) {
    const isRemote = String(taskId).startsWith('remote-');
    const cleanId = isRemote ? taskId.substring(7) : taskId;
    const activeWs = getActiveWorkspace();
    await assertTaskWorkspaceWritable(activeWs);
    const activeWritePath = await resolveTasksPathForWrite(activeWs, false);
    const archiveWritePath = await resolveTasksPathForWrite(activeWs, true);
    let taskToArchive = null;

    // Primer paso: Eliminar de activos sin recomputar estadísticas aún (recomputeStats: false)
    await atomicWrite(activeWritePath, (db) => {
        const tasks = db.tasks || [];
        const idx = tasks.findIndex(t => String(t.id) === String(cleanId));
        if (idx === -1) throw new Error(`Tarea #${cleanId} no encontrada en activos.`);
        taskToArchive = tasks.splice(idx, 1)[0];
        db.last_updated_by = _currentUser?.login || 'Sistema';
        return db;
    }, `chore: archivar tarea #${cleanId}`, {
        mergeStrategy: (local) => local,
        recomputeStats: false,
        forceRemote: isRemote
    });

    if (!taskToArchive) return;

    // Segundo paso: Añadir al archivo y recomputar estadísticas una sola vez al final (recomputeStats: true)
    await atomicWrite(archiveWritePath, (db) => {
        if (!db.tasks) db.tasks = [];
        if (!db.tasks.find(t => String(t.id) === String(cleanId))) {
            db.tasks.push(taskToArchive);
        }
        db.last_updated_by = _currentUser?.login || 'Sistema';
        return db;
    }, `chore: tarea #${cleanId} movida al archivo`, {
        mergeStrategy: (local, remote) => {
            local.tasks = mergeTaskArrays(local.tasks || [], remote.tasks || []);
            return local;
        },
        recomputeStats: true,
        forceRemote: isRemote
    });
}

/**
 * Restaura una tarea desde el archivo a activos.
 */
async function restoreTask(taskId) {
    const isRemote = String(taskId).startsWith('remote-');
    const cleanId = isRemote ? taskId.substring(7) : taskId;
    const activeWs = getActiveWorkspace();
    await assertTaskWorkspaceWritable(activeWs);
    const activeWritePath = await resolveTasksPathForWrite(activeWs, false);
    const archiveWritePath = await resolveTasksPathForWrite(activeWs, true);
    let taskToRestore = null;

    // Primer paso: Eliminar del archivo sin recomputar estadísticas aún (recomputeStats: false)
    await atomicWrite(archiveWritePath, (db) => {
        const tasks = db.tasks || [];
        const idx = tasks.findIndex(t => String(t.id) === String(cleanId));
        if (idx === -1) throw new Error(`Tarea #${cleanId} no encontrada en el archivo.`);
        taskToRestore = tasks.splice(idx, 1)[0];
        db.last_updated_by = _currentUser?.login || 'Sistema';
        return db;
    }, `chore: desarchivar tarea #${cleanId}`, {
        mergeStrategy: (local) => local,
        recomputeStats: false,
        forceRemote: isRemote
    });

    if (!taskToRestore) return;

    // Segundo paso: Añadir a activos y recomputar estadísticas una sola vez al final (recomputeStats: true)
    await atomicWrite(activeWritePath, (db) => {
        if (!db.tasks) db.tasks = [];
        if (!db.tasks.find(t => String(t.id) === String(cleanId))) {
            db.tasks.push(taskToRestore);
        }
        db.last_updated_by = _currentUser?.login || 'Sistema';
        return db;
    }, `chore: tarea #${cleanId} restaurada desde el archivo`, {
        mergeStrategy: (local, remote) => {
            local.tasks = mergeTaskArrays(local.tasks || [], remote.tasks || []);
            return local;
        },
        recomputeStats: true,
        forceRemote: isRemote
    });
}

/**
 * Actualiza el presupuesto del estudio.
 */
async function updateBudget(mutatorFn, commitMessage) {
    return atomicWrite('_data/studio_budget.json', mutatorFn, commitMessage, mergeBudgetObjects);
}

/**
 * Actualiza el perfil de un miembro del equipo.
 */
async function updateMemberProfile(memberName, profileDelta) {
    await atomicWrite('assets/data/team_profiles.json', (db) => {
        if (!db.members[memberName]) throw new Error(`Miembro ${memberName} no encontrado en team_profiles.json.`);
        db.members[memberName] = { ...db.members[memberName], ...profileDelta };
        db.last_updated = new Date().toISOString();
        return db;
    }, `chore: actualizar perfil de ${memberName} (profiles)`, (local, remote) => {
        const merged = { ...remote };
        merged.members[memberName] = { ...remote.members[memberName], ...local.members[memberName] };
        return merged;
    });

    try {
        const response = await fetch('/assets/data/team_profiles.json');
        if (!response.ok) throw new Error('No se pudo cargar team_profiles.json');
        const profilesRes = { content: await response.json() };
        const profile = profilesRes.content.members[memberName];

        await atomicWrite('assets/data/team.json', (team) => {
            const memberIndex = team.findIndex(m =>
                (m.github && m.github.toLowerCase().includes(profile.github_username.toLowerCase())) ||
                (m.name.toLowerCase().includes(memberName.toLowerCase()))
            );
            if (memberIndex !== -1) {
                team[memberIndex].name = profile.display_name;
                team[memberIndex].role = profile.role;
                team[memberIndex].description = profile.bio;
                team[memberIndex].image = `https://github.com/${profile.github_username}.png`;
                if (profile.links && profile.links.github) team[memberIndex].github = profile.links.github;
                if (profile.portfolio) team[memberIndex].portfolio = profile.portfolio;
            }
            return team;
        }, `chore: sincronizar team.json con perfil de ${memberName}`, (local) => local);
    } catch (err) {
        console.error('Failed to sync team.json:', err);
    }
}

/**
 * Actualiza la configuración de IA de un miembro.
 * @deprecated AI config is now managed locally in localStorage ('hy_ai_config').
 */
async function updateMemberAiConfig(memberName, aiConfig) {
    console.warn('[GITHUB-API] updateMemberAiConfig is deprecated and no longer commits to repository.');
    return { success: true, changed: false };
}

/**
 * Actualiza el estado global del panel de Jules.
 */
async function updateJulesGlobalArchive(id, archiveData) {
    return atomicWrite('_data/jules_panel_state.json', (db) => {
        if (!db.archive) db.archive = {};
        if (archiveData === null) {
            delete db.archive[id];
        } else {
            db.archive[id] = archiveData;
        }
        db.last_updated = new Date().toISOString();
        db.last_updated_by = _currentUser?.login || 'Sistema';
        return db;
    }, `chore: actualizar archivo Jules global (#${id})`, (local, remote) => {
        const merged = { ...remote };
        if (!merged.archive) merged.archive = {};
        if (archiveData === null) delete merged.archive[id];
        else merged.archive[id] = archiveData;
        return merged;
    });
}

// ─── OPERACIONES DE REPOSITORIO Y ORGANIZACIÓN ─────────────────

const githubOps = {
    /**
     * Recupera todos los repositorios de la organización Hypenosys.
     * @returns {Promise<Array>} Lista de repositorios.
     */
    fetchRepositories: async () => {
        const headers = getHeaders();
        const response = await fetch(`${GITHUB_API_BASE}/orgs/${REPO_OWNER}/repos?per_page=100&type=all&sort=full_name`, {
            headers
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ message: 'Unknown error' }));
            throw new Error(`GitHub API Error: ${response.status} - ${error.message}`);
        }

        const repos = await response.json();
        return repos.map(repo => ({
            id: repo.id,
            name: repo.name,
            full_name: repo.full_name,
            description: repo.description,
            private: repo.private,
            html_url: repo.html_url,
            updated_at: repo.updated_at,
            archived: repo.archived,
            owner: repo.full_name.split('/')[0]
        }));
    },

    /**
     * Recupera las ramas de un repositorio específico.
     * @param {string} repoName Nombre del repositorio o 'owner/repo'.
     * @param {string} [owner=REPO_OWNER] Propietario del repositorio.
     * @returns {Promise<Array>} Lista de ramas.
     */
    fetchBranches: async (repoName, owner = REPO_OWNER) => {
        if (repoName && repoName.includes('/')) {
            // Remove Jules prefix if present
            const clean = repoName.replace('sources/github/', '');
            const parts = clean.split('/');
            if (parts.length >= 2) {
                owner = parts[0];
                repoName = parts[1];
            } else {
                repoName = parts[0];
            }
        }
        const headers = getHeaders();
        const response = await fetch(`${GITHUB_API_BASE}/repos/${owner}/${repoName}/branches?per_page=100`, {
            headers
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ message: 'Unknown error' }));
            throw new Error(`GitHub API Error: ${response.status} - ${error.message}`);
        }

        return await response.json();
    },

    /**
     * Recupera detalles de un repositorio.
     */
    fetchRepo: async (repoFullName) => {
        let repo = repoFullName;
        let owner = REPO_OWNER;

        if (repoFullName && repoFullName.includes('/')) {
            const clean = repoFullName.replace('sources/github/', '');
            const parts = clean.split('/');
            if (parts.length >= 2) {
                owner = parts[0];
                repo = parts[1];
            } else {
                repo = parts[0];
            }
        }

        const headers = getHeaders();
        const response = await fetch(`${GITHUB_API_BASE}/repos/${owner}/${repo}`, {
            headers
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ message: 'Unknown error' }));
            throw new Error(`GitHub API Error: ${response.status} - ${error.message}`);
        }

        return await response.json();
    }
};

// ─── GESTIÓN DE TAREAS AVANZADA (TASK OPS) ────────────────────

const taskOps = {
    FILE_PATH: '_data/dashboard_tasks.json',

    /**
     * Crea una tarea con metadatos adicionales y estado de loop de Jules.
     */
    createTask: async (task) => {
        const activeWs = getActiveWorkspace();
        await assertTaskWorkspaceWritable(activeWs);
    const writePath = await resolveTasksPathForWrite(activeWs, false);
        return await atomicWrite(writePath, (db) => {
            const now = new Date().toISOString();
            const newTask = {
                ...task,
                id: task.id || `TASK-${Date.now()}`,
                created_at: now,
                updated_at: now,
                jules_loop_estado: task.jules_loop_estado || 'sin_loop'
            };
            if (!db.tasks) db.tasks = [];
            db.tasks.push(newTask);
            db.last_updated = now;
            return db;
        }, `feat: nueva tarea ${task.titulo}`, { recomputeStats: true });
    },

    /**
     * Actualiza una tarea con soporte para deltas.
     */
    updateTask: async (taskId, delta) => {
        const activeWs = getActiveWorkspace();
        await assertTaskWorkspaceWritable(activeWs);
    const writePath = await resolveTasksPathForWrite(activeWs, false);
        return await atomicWrite(writePath, (db) => {
            const idx = (db.tasks || []).findIndex(t => t.id === taskId);
            if (idx === -1) throw new Error(`Tarea ${taskId} no encontrada`);

            db.tasks[idx] = {
                ...db.tasks[idx],
                ...delta,
                updated_at: new Date().toISOString()
            };
            db.last_updated = new Date().toISOString();
            return db;
        }, `chore: actualizar tarea ${taskId}`, { recomputeStats: true });
    },

    /**
     * Obtiene todas las tareas actuales.
     */
    getAllTasks: async () => {
        const activeWs = getActiveWorkspace();
        const { content } = await fetchTasksWithDualRead(activeWs, false);
        return (content && content.tasks) || [];
    }
};

// ─── ESTADO GLOBAL ───────────────────────────────────────────
let _currentUser = null;

// ─── VALIDACIÓN Y PERSISTENCIA DE USUARIO ─────────────────────
const _originalValidateToken = validateToken;
async function validateTokenAndStore() {
    const result = await _originalValidateToken();
    if (result.valid && result.user) {
        console.log('[AUTH] Token valid:', result.user.login);
        _currentUser = result.user;
    } else {
        if (getAuthToken()) {
            console.log('[AUTH] Token invalid, clearing auth');
        }
    }
    return result;
}

// ─── CROSS-TAB SYNC ENGINE ─────────────────────────────────────

const SYNC_CHANNEL_NAME = 'hypenosys_neural_sessions_sync';
let _syncChannel = null;

try {
    _syncChannel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    _syncChannel.onmessage = (event) => {
        const { type, filePath } = event.data;
        console.log(`[SYNC] Message received: ${type} ${filePath || ''}`);

        if (type === 'data-updated') {
            // Trigger refresh in dashboard if active
            if (typeof window.refreshDashboardData === 'function') {
                window.refreshDashboardData();
            }
            // Trigger refresh in jules panel if active
            if (typeof window.refreshDashboard === 'function') {
                window.refreshDashboard();
            }
        }
    };
} catch (e) {
    console.warn('[SYNC] BroadcastChannel not supported or failed:', e);
}

function broadcastUpdate(filePathOrOptions) {
    if (_syncChannel) {
        if (typeof filePathOrOptions === 'string') {
            _syncChannel.postMessage({ type: 'data-updated', filePath: filePathOrOptions });
        } else if (isPlainObject(filePathOrOptions)) {
            _syncChannel.postMessage({ type: 'data-updated', ...filePathOrOptions });
        }
    }
}

// ─── EXPOSICIÓN DE API GLOBAL (window.githubApi) ───────────────

window.githubApi = window.githubApi || {};
Object.defineProperty(window.githubApi, 'user', {
    get: function () { return _currentUser; },
    set: function (val) { _currentUser = val; },
    enumerable: true,
    configurable: true
});

window.githubApi = Object.assign(window.githubApi, {
    // Métodos de autenticación
    setToken(token, rememberMe = false) {
        if (!token) return;
        const cleanToken = token.trim();
        this.clearAuth();
        if (rememberMe) {
            localStorage.setItem('gh_access_token', cleanToken);
        } else {
            sessionStorage.setItem('gh_access_token', cleanToken);
        }
    },

    async exchangeCodeForToken(code) {
        const rememberMe = sessionStorage.getItem('auth_remember_me') === 'true';
        sessionStorage.removeItem('auth_remember_me');

        try {
            const response = await fetch('https://hypenosys-gatekeeper-v2.axlffcc.workers.dev', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    code: code,
                    client_id: window.HY_OAUTH_CONFIG.clientId
                })
            });
            const data = await response.json();

            if (data.access_token) {
                this.setToken(data.access_token, rememberMe);
                return await this.validateToken();
            } else {
                throw new Error(data.error || 'No se recibió token del gatekeeper');
            }
        } catch (e) {
            console.error('[AUTH] Exchange failed:', e);
            throw e;
        }
    },

    clearAuth() {
        localStorage.removeItem('gh_access_token');
        localStorage.removeItem('github_token');
        sessionStorage.removeItem('gh_access_token');
        sessionStorage.removeItem('github_token');
        localStorage.removeItem('jules_sessions_cache');
        _currentUser = null;
    },

    setRepo(repo) {
        if (!repo) return;
        localStorage.setItem('github_repo', repo);
    },

    // Métodos de compatibilidad legacy
    getFile,
    updateFile,

    // Workspace Management
    getActiveWorkspace,
    getTasksPathForWorkspace,
    getOrgMetaPath,
    resolveTasksPathForWrite,
    fetchTasksWithDualRead,
    fetchOrgMetaWithDualRead,

    async setActiveWorkspace(ws) {
        localStorage.setItem('hy_active_workspace', ws);
        window.dispatchEvent(new Event('workspaceChanged'));
        const tasksPath = await resolveTasksPathForWrite(ws, false);
        const archivePath = await resolveTasksPathForWrite(ws, true);
        broadcastUpdate({ filePath: tasksPath, tasksPath, archivePath });
    },

    // Core API
    validateToken: validateTokenAndStore,
    getAuthToken,
    fetchFileWithSha,
    createTask,
    updateTaskStatus,
    updateTask,
    setTheMachineIssueDots,
    archiveTask,
    restoreTask,
    updateBudget,
    updateMemberProfile,
    updateMemberAiConfig,
    updateJulesGlobalArchive,
    atomicWrite,
    recomputeAndSaveStats,
    deleteFile,

    // Métodos de Repositorio (reemplazo de githubOps)
    getRepos: githubOps.fetchRepositories,
    getOrgRepos: githubOps.fetchRepositories,
    getBranches: githubOps.fetchBranches,
    getRepo: githubOps.fetchRepo,

    // Fórmulas
    computeFixedFoundRatio,
    computeLayerA,
    computeLayerB,
    computeBurnoutIndex,
    computeTasksPerHour,
    computeQASolvedPct,
    computeErrorRate,
    roleMonthlyTotal,
    totalMonthlyExpenses,
    cumulativeProfitLoss,
    salesNeededBreakEven
});

// Exponer objetos auxiliares para compatibilidad
window.githubOps = githubOps;
window.taskOps = taskOps;

/**
 * Clase LegacyGitHubAPI para compatibilidad hacia atrás.
 */
class LegacyGitHubAPI {
    constructor() {
        this.token = getAuthToken();
        this.repo = REPO_OWNER + '/' + REPO_NAME;
    }
    async validateToken() {
        const res = await validateToken();
        if (!res.valid) throw new Error('Unauthorized');
        return res.user;
    }
    async fetchIssues() { return []; }
}
window.LegacyGitHubAPI = LegacyGitHubAPI;

// ─── FUNCIONES DE CÁLCULO DE CAPAS (STATS) ─────────────────────

function computeLayerA(allTasks, members, memberMapping, currentMilestone) {
    const stats = {};
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    members.forEach(member => {
        const handle = Object.keys(memberMapping).find(h => memberMapping[h] === member);
        const memberTasks = allTasks.filter(t =>
            t.resuelto_por === member ||
            (t.asignados && t.asignados.includes(handle))
        );
        const completedTasks = memberTasks.filter(t => t.estado === 'OK');

        const allTimeCompleted = completedTasks.length;
        const milestoneCompleted = completedTasks.filter(t => t.milestone === currentMilestone).length;
        const weekCompleted = completedTasks.filter(t => {
            const completionDate = new Date(t.fecha);
            return completionDate >= startOfWeek;
        }).length;

        const typeBreakdown = {};
        completedTasks.forEach(t => {
            const type = t.task_type || 'feature';
            typeBreakdown[type] = (typeBreakdown[type] || 0) + 1;
        });

        const ramaBreakdown = {};
        completedTasks.forEach(t => {
            ramaBreakdown[t.rama] = (ramaBreakdown[t.rama] || 0) + 1;
        });

        const tagFreq = {};
        completedTasks.forEach(t => {
            (t.tags || []).forEach(tag => {
                tagFreq[tag] = (tagFreq[tag] || 0) + 1;
            });
        });

        let totalWeightedDays = 0;
        let totalWeight = 0;
        let hasEstimates = false;
        completedTasks.forEach(t => {
            const end = new Date(t.fecha);
            const startStr = t.start_date || t.fecha_creacion || t.fecha;
            const start = new Date(startStr);
            if (!isNaN(start) && !isNaN(end)) {
                const days = Math.max(0.5, (end - start) / (1000 * 60 * 60 * 24));
                const weight = t.story_points || t.estimated_hours || 1;
                totalWeightedDays += (days * weight);
                totalWeight += weight;
                if (!t.start_date) hasEstimates = true;
            }
        });
        const avgSpeed = totalWeight > 0 ? totalWeightedDays / totalWeight : 0;

        let unblockedCount = 0;
        completedTasks.forEach(t => {
            const taskId = String(t.id);
            const dependents = allTasks.filter(other => (other.blocked_by || []).includes(taskId));
            unblockedCount += dependents.length;
        });

        let commentCount = 0;
        allTasks.forEach(t => {
            const isAssigned = (t.asignados || []).includes(handle);
            if (!isAssigned) {
                (t.comments || []).forEach(c => {
                    if (c.author_login === handle) commentCount++;
                });
            }
        });

        let reopens = 0;
        let reprioritizations = 0;
        memberTasks.forEach(t => {
            (t.change_log || []).forEach(log => {
                if (log.field === 'estado') {
                    const terminalStates = ['OK', 'Closed', 'Done'];
                    if (terminalStates.includes(log.old_value) && !terminalStates.includes(log.new_value)) {
                        reopens++;
                    }
                }
                if (log.field === 'prioridad') {
                    reprioritizations++;
                }
            });
        });

        const activeTasks = memberTasks.filter(t => !['OK', 'Closed', 'Obsolete'].includes(t.estado));
        const totalStoryPoints = activeTasks.reduce((sum, t) => sum + (t.story_points || 0), 0);

        const weeklyVelocity = {};
        for (let i = 7; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(today.getDate() - (i * 7));
            const weekNum = getWeekNumberForStats(d);
            weeklyVelocity[weekNum] = 0;
        }

        const tasksToGroup = completedTasks.length > 0 ? completedTasks : memberTasks;
        tasksToGroup.forEach(t => {
            const dateStr = (completedTasks.length > 0) ? t.fecha : (t.fecha_creacion || t.fecha);
            const weekNum = getWeekNumberForStats(new Date(dateStr));
            if (weeklyVelocity[weekNum] !== undefined) {
                weeklyVelocity[weekNum] += (t.story_points || 1);
            }
        });

        stats[handle || member] = {
            member_name: member,
            completed: {
                all_time: allTimeCompleted,
                milestone: milestoneCompleted,
                week: weekCompleted
            },
            weekly_velocity: weeklyVelocity,
            type_breakdown: typeBreakdown,
            rama_breakdown: ramaBreakdown,
            tag_frequency: tagFreq,
            avg_completion_speed: {
                days: parseFloat(avgSpeed.toFixed(2)),
                estimated_start: hasEstimates
            },
            dependency_impact: unblockedCount,
            comment_activity: commentCount,
            volatility: {
                reopens,
                reprioritizations
            },
            workload: {
                active_tasks: activeTasks.length,
                story_points: totalStoryPoints
            }
        };
    });
    return stats;
}

function computeLayerB(allTasks, members, memberMapping, currentMilestone) {
    const today = new Date();
    const milestoneTasks = allTasks.filter(t => t.milestone === currentMilestone);
    const completedInMilestone = milestoneTasks.filter(t => t.estado === 'OK');

    const velocityTrend = {};
    for (let i = 7; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - (i * 7));
        const weekNum = getWeekNumberForStats(d);
        velocityTrend[weekNum] = 0;
    }

    if (completedInMilestone.length > 0) {
        completedInMilestone.forEach(t => {
            const weekNum = getWeekNumberForStats(new Date(t.fecha));
            if (velocityTrend[weekNum] !== undefined) {
                velocityTrend[weekNum]++;
            }
        });
    } else {
        milestoneTasks.forEach(t => {
            const dateStr = t.fecha_creacion || t.fecha;
            const weekNum = getWeekNumberForStats(new Date(dateStr));
            if (velocityTrend[weekNum] !== undefined) {
                velocityTrend[weekNum]++;
            }
        });
    }

    const activeTasks = allTasks.filter(t => !['OK', 'Closed', 'Obsolete'].includes(t.estado));
    const bugsActive = activeTasks.filter(t => t.task_type === 'bug').length;
    const bugRate = activeTasks.length > 0 ? (bugsActive / activeTasks.length) : 0;

    const blockedTasksCount = activeTasks.filter(t => (t.blocked_by || []).length > 0).length;

    const tagHeatmap = {};
    activeTasks.forEach(t => {
        const tags = t.tags || [];
        if (tags.length > 0) {
            tags.forEach(tag => {
                tagHeatmap[tag] = (tagHeatmap[tag] || 0) + 1;
            });
        } else {
            if (t.task_type) tagHeatmap[t.task_type] = (tagHeatmap[t.task_type] || 0) + 1;
            if (t.rama) tagHeatmap[t.rama] = (tagHeatmap[t.rama] || 0) + 1;
        }
    });

    const remainingTasks = milestoneTasks.filter(t => !['OK', 'Closed', 'Obsolete'].includes(t.estado)).length;

    const leaderboard = {};
    members.forEach(member => {
        const handle = Object.keys(memberMapping).find(h => memberMapping[h] === member);
        const mTasks = milestoneTasks.filter(t => t.resuelto_por === member || (t.asignados && t.asignados.includes(handle)));
        const mCompleted = mTasks.filter(t => t.estado === 'OK');

        const mvpPoints = mCompleted.reduce((sum, t) => sum + (t.completitud || 0), 0);
        const bugsSolved = mCompleted.filter(t => t.task_type === 'bug').length;

        let unblockedCount = 0;
        mCompleted.forEach(t => {
            const taskId = String(t.id);
            const dependents = allTasks.filter(other => (other.blocked_by || []).includes(taskId));
            unblockedCount += dependents.length;
        });

        let totalDays = 0;
        let totalSP = 0;
        mCompleted.forEach(t => {
            const end = new Date(t.fecha);
            const start = new Date(t.start_date || t.fecha_creacion || t.fecha);
            const days = Math.max(0.5, (end - start) / (1000 * 60 * 60 * 24));
            totalDays += days;
            totalSP += (t.story_points || 1);
        });
        const velocity = totalDays > 0 ? totalSP / totalDays : 0;

        const researchSolved = mCompleted.filter(t => t.task_type === 'research').length;
        const artTasks = mCompleted.filter(t => t.rama === 'ART').length;

        let commentCount = 0;
        allTasks.forEach(t => {
            const isAssigned = (t.asignados || []).includes(handle);
            if (!isAssigned) {
                (t.comments || []).forEach(c => {
                    if (c.author_login === handle) commentCount++;
                });
            }
        });

        leaderboard[handle || member] = {
            member_name: member,
            mvp_points: mvpPoints,
            bugs_solved: bugsSolved,
            unblocked_count: unblockedCount,
            velocity: velocity,
            research_solved: researchSolved,
            art_tasks: artTasks,
            comments_left: commentCount
        };
    });

    const winners = {
        mvp: findWinner(leaderboard, 'mvp_points'),
        bug_slayer: findWinner(leaderboard, 'bugs_solved'),
        unblocker: findWinner(leaderboard, 'unblocked_count'),
        velocity_king: findWinner(leaderboard, 'velocity'),
        researcher: findWinner(leaderboard, 'research_solved'),
        art_lead: findWinner(leaderboard, 'art_tasks'),
        collaborator: findWinner(leaderboard, 'comments_left')
    };

    return {
        velocity_trend: velocityTrend,
        bug_rate: parseFloat(bugRate.toFixed(4)),
        blocker_health: blockedTasksCount,
        tag_heatmap: tagHeatmap,
        milestone_tasks_remaining: remainingTasks,
        hall_of_fame_winners: winners,
        leaderboard: leaderboard
    };
}

function findWinner(leaderboard, metric) {
    let winner = null;
    let maxVal = -1;
    for (const [handle, stats] of Object.entries(leaderboard)) {
        if (stats[metric] > maxVal) {
            maxVal = stats[metric];
            winner = { handle, name: stats.member_name, value: maxVal };
        }
    }
    return winner;
}

function getWeekNumberForStats(d) {
    d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return `${d.getUTCFullYear()}-W${weekNo}`;
}

console.log('[GITHUB-API] Unified library loaded');
