# CHANGELOG

## [Unreleased]

- **HypenOS / TC:** selector experimental desactivado por defecto hasta validar y desplegar el servicio TC; navegación y referencias previas independientes del rollout.

- **HypenOS / TC:** selector dev de proyectos TC autorizados con recepción por ventana, origen y nonce, comprobación de membresía y referencia temporal sin escritura ni transferencia de credenciales. Requiere el PR TC #870 para funcionamiento real.

- **HypenOS:** enlaces exactos a tareas y dependencias con contexto de workspace, nodos navegables, acceso a referencias TC explícitas y seguimiento de los módulos originales; sin sustituir tareas ausentes ni inferir permisos TC.

- **Engineering Control:** paneles R5–R7 con capturas CI reales, filtros de lecciones, recomendaciones sin asignación, benchmark propio y doce checks del piloto.

- **Engineering Quality (R7):** benchmark propio de contratos, escenarios adversariales y legítimos por familia, scorecard reproducible separado del benchmark upstream; sin autoridad de merge.

- **HAIS · deuda pública española (2026-12-13):** diez referencias de letras, bonos y obligaciones mediante widget TradingView y gráficos por plazo, sin cifras simuladas ni dependencia de FRED. Ingestión oficial del Banco de España pendiente de validación e integración en el backend.

- **Engineering Quality (R6):** selección auditable de especialistas por cambios Git reales, riesgo, superficies y lecciones propuestas; sin asignación automática ni autorización de merge.

- **Engineering Quality (R5):** registro persistente de evidencias históricas, lecciones propuestas con deduplicación y consultas de contexto por agente/superficie; sin promoción automática de políticas ni atribución de causas no verificadas.

- **Engineering Quality (R4):** vista Engineering Control en HypenOS con checks públicos del HEAD actual y captura histórica de CI vinculada a SHA/run/job, estados no verificados y acceso al workspace Hypenosys. Sin acciones de escritura ni cambios de autenticación.

- **Engineering Quality (R3):** contrato informativo de evidencias GitHub con asociación PR/base/head, workflow/intento/job/check, revisión candidata y distinción de merge y despliegue; sin autoridad de cierre ni de merge.

- **Engineering Quality (R2):** observación de diffs reales vinculada a commits, informes saneados por regla, muestra histórica first-parent y detección semántica de cambios de dependencias. Sin bloqueos por hallazgos ni autorización de merges.

- **Engineering Quality (R1):** benchmark reproducible de controles de ingeniería, procedencia de casos externos y cuatro familias adicionales de detección. CI de solo lectura; sin cambios en permisos, orquestación ni merges.

- **Kanban de THE MACHINE:** Paco y BoinaBot aparecen en los filtros del tablero. Se filtran y editan solo sus etiquetas exactas en los Issues canónicos, sin cambiar otros campos, miembros ni permisos.

- **Kanban y despliegues dev:** en HAIS, Paco supervisa y BoinaBot ejecuta en filtros de asignación, sin cambiar permisos. Editar tareas, sus archivos o las estadísticas del tablero ya no inicia el workflow de Pages dev.

- **Kanban de Hypenosys:** la barra rápida muestra 🤖BoinaBot y 🤖Paco junto a los miembros. Las píldoras filtran solo por asignación, sin cambiar perfiles ni permisos.

### Security
- **Cloudflare Pages static headers (2026-11-18):** Add nosniff and strict-origin-when-cross-origin; Pages Functions, CSP and HSTS require separate verification.

### Added
- **Auditoría de misión y compliance (2026-11-18):** portada con misión, proyectos verificables, H1 accesible y navegación por teclado; pruebas y CI específicas; matriz de 23 riesgos documentada. No se proclama cumplimiento total.

### Fixed
- **Privacidad y seguridad (2026-11-18):** avisos explícitos de riesgos de localStorage/PAT, eliminación de garantías no verificadas sobre tráfico externo y test Matomo corregido para localhost.

### Changed
- Updated Hypenosys visual identity v2: locally hosted pixel-art wordmark, browser favicon, mobile icons and header artwork (2026-11-18).
- **Public identity and legal navigation (2026-11-18):** Clarified Hypenosys as a volunteer, experimental, non-revenue open-source initiative; added legal and cookie information and consistent public footer. Kept legal disclosure limitations explicit pending verification.
- **Compatibility:** Retained shared authentication/settings shell on existing default-layout pages; included legal navigation on HAIS layout.
- **Privacy:** Removed unverified third-party and IP-anonymization guarantees from consent UI. Further browser and infrastructure validation required.


### Changed
- **HAIS FRED evidence (2026-11-15):** Official DGS2 4.86% and DGS10 5.10% (2026-11-12 observations, published 2026-11-13). No gateway or other market freshness verification; task #900043 remains Working 30%, PAPER-only.

### Changed
- **HAIS FRED evidence (2026-11-11):** Recorded official DGS2/DGS10 observations dated 2026-11-09 in task #900043. This does not verify HAIS gateway availability or other market feeds. Task remains Working 30%; PAPER-only.

### Changed
- **HAIS revisión 2026-11-10:** PR backend #25 fusionada tras CI verde: pruebas offline de rechazo de FRED DGS10 futuro, caducado e incompleto sin caché parcial. Se registran CI/deploy develop y publicación oficial DGS2 del 06-11 en el Kanban; HTTPS público, gateway y frescura de otras fuentes siguen sin verificar. PAPER-only.


### Added
- **HAIS CoinGecko fail-closed browser coverage (2026-11-09)**: Playwright offline checks reject future-dated APE and incomplete ETH quotes without displaying invented or unverified prices. Kanban evidence links verified backend CI and dev deploy; HTTPS public gateway and upstream freshness remain unverified. PAPER-only.

### Changed
- **HAIS market evidence (2026-11-08)**: Recorded latest verified develop CI and dev deployment, FRED DGS2/DGS10 publication dates, inaccessible public gateway smoke, and pending backend crypto freshness tests in HAIS Kanban. No task closures or LIVE trading.

### Fixed
- **Jules Panel chat and Claude supervision**: Preserve the reader's scroll position during polling and streaming, avoid rebuilding unchanged transcripts, and prevent reflected workspace broadcasts. Restore previously authorized Claude supervision after reload while preserving manual pauses, reviewed plan versions, decision limits and session isolation. Save review output to the current conversation after cross-tab refreshes, persist review errors, and display the actual supervision policy and limit.

### Fixed
- **Claude Neural Chat**: Preserve the in-flight conversation during cross-tab synchronization so Claude replies remain visible and persisted. Optional task-context preparation is bounded and failures before the provider are saved in the transcript. Keep message selection inside each bubble, visible and keyboard accessible, removing the floating hover artifact. Refresh the standalone script cache versions.

### Changed
- **HAIS market evidence (2026-11-03)**: Linked the tested China 10Y/Brent widget-only catalog fix and latest verified CI/deploy runs in the HAIS Kanban; real provider freshness and the protected gateway remain unverified. PAPER-only.

### Fixed
- **Jules integration and dev deployment**: Updated completion contracts to use the canonical Kanban `OK` state, verify exact task/session association and idempotence, and run Claude/Jules workspace checks before deployment.

### Changed
- **Neural workspaces**: Updated Claude and Jules with a purple segmented selector, development actions, a shared composer, task context and supervision cards. Jules now includes a session table with execution/history filters and an operational summary driven by existing session data.

### Added
- **HAIS-001 pilot bootstrap**: Added a 24-task dependency backlog, a PAPER-only validation script, CI contract checks and an onboarding runbook. No production secrets or trading permissions are enabled.

### Fixed
- **Command Center Access Control**: Centralized team access validation (`validateToken`) and role resolution (`isAdmin`) dynamically from `assets/data/team_profiles.json`, eliminating hardcoded whitelist arrays and allowing instant propagation of member role changes across the platform.

### Added
- **Multi-tenant Organizations**: Added support to dynamically select, switch, and create multiple organizations saved on GitHub under custom directory structures `_data/orgs/{orgId}/`.
- **Personal Kanban (Local Only)**: Integrated a completely separate personal workspace backed strictly by browser `localStorage` (`hy_personal_tasks`, `hy_personal_archive`, etc.) with identical field options, restricted user context mapping, and standalone fallback support.
- **Local Import/Export Tools**: Built client-side JSON serialization and schema validation tools to export and import personal Kanban workspaces directly through file input streams.

### Fixed
- **SVN Bridge**: Fixed broken path extraction heuristic in `extractPath` for Spanish natural language queries.
- **SVN Bridge**: Replaced silent failures with "fail-loud" logic, injecting descriptive error messages into the context to prevent AI hallucinations when data retrieval fails.
- **SVN Bridge**: Improved intent detection and path extraction with a multi-pass approach (file extensions, multi-segment paths, trigger words, and capitalized acronym exclusions).

Todas las actualizaciones notables de Hypenosys se documentarán en este archivo.
El formato está basado en [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---



