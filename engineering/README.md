# Engineering Quality — R1

Comparación reproducible con Software Factory, sin agentes ni infraestructura externa. No instala skills ni ejecuta comandos de terceros.

## Ejecutar

Desde la raíz, con Node.js 22:

```sh
node --test engineering/tests/*.test.mjs
node engineering/benchmark.mjs
```

La comparación usa los 86 casos originales, el evaluador original y su función de puntuación sin modificaciones. Se comprueba cada blob Git antes de evaluar. El objetivo exigido es 42/54 y 0/32 para la reproducción de referencia y 54/54 y 0/32 para la variante de Hypenosys; no se considera conseguido hasta ejecutar las pruebas. Los casos limpios mantienen las tolerancias originales.

## Procedencia

- Fuente: https://github.com/cbeeswax/software-factory/tree/16608e798b028eb13f45dc22b54d700dd871a07c
- Licencia: Unlicense (copia íntegra en upstream/LICENSE).
- upstream/ contiene únicamente módulos, fixtures y resultados de referencia; se conserva byte a byte. El manifiesto documenta los blobs Git.
- core/extra-checks.mjs y benchmark.mjs son la adaptación propia. Los checks son heurísticos y no certifican la ausencia de fallos. La detección de dependencias requiere encabezado visible y no verifica semánticamente el lockfile; stubs pueden ser intencionales; políticas CI deben distinguir excepciones autorizadas. No se usa el score como aprobación de merge.

## Alcance y siguiente fase

El workflow read-only valida el benchmark y tests, no ejecuta agentes, ni aplica el scanner a PRs reales, ni despliega ni modifica tareas. No reproduce el replay histórico de upstream. No se ha medido rendimiento real de agentes. Próxima fase: evaluación de diffs reales en modo observación, validación semántica de manifiestos, controles de evidencia y SHA, y UI que consuma resultados verificables. No se toca auth, Jules, HAIS HOLD, THE MACHINE NO-GO, master ni la política de merges.

## R2 — Observación de cambios reales

`node engineering/observe.mjs BASE_SHA HEAD_SHA` analiza el diff desde el merge-base; `node engineering/observe.mjs --history HEAD_SHA` toma los tres últimos cambios first-parent de la base. Se requieren SHA completos y objetos Git disponibles. El informe JSON contiene hashes, cobertura y recuentos por regla, sin diffs, rutas, secretos ni logs de comandos. Los hallazgos no fallan CI y nunca autorizan un merge; errores de lectura o formato sí hacen fallar la observación. El workflow PR usa el código de la propia rama, no una política independiente de confianza: sus resultados son informativos, no controles obligatorios. No ejecuta comandos del diff, no usa secretos ni escribe en el repositorio. Los artefactos caducan a los siete días.

La comparación semántica JSON detecta cambios de dependencias aunque no aparezca el encabezado en el diff. Una modificación de lockfile no certifica que sea coherente; monorepos y excepciones necesitan revisión. Binarios, borrados completos, cambios de modo y archivos sin texto quedan fuera de parte de los controles; rutas no representables fallan explícitamente. No se calcula precisión sin etiquetado humano. Los datos sintéticos del benchmark y las reglas pueden producir hallazgos en este propio PR. No se cambia el mecanismo de merge ni se activa ningún gate obligatorio.

## R3 — Contrato de evidencias (piloto PR de ingeniería)

`node engineering/evidence.mjs PR_NUMBER BASE_SHA HEAD_SHA` consulta GitHub por HTTPS (GH_TOKEN opcional, solo lectura). Exige identidad de repositorio, PR interno hacia develop y SHA completos; valida el snapshot del PR antes y después. Para cinco workflows del piloto identifica el run más reciente, su intento, PR y base/head, job y check corroborado. Un run nuevo pendiente no hereda un PASS antiguo. El informe separa CI, revisión candidata, merge reportado, despliegue y vínculo de tarea. No acepta una revisión del autor o bot como aprobación independiente; tampoco prueba que un candidato humano tenga autoridad. Cloudflare se registra como check observado, nunca como despliegue. No hay acceso verificado a reglas de protección, ni prueba de vínculo de tarea canónica: ambos siguen sin verificar. La política fija es de ingeniería, no todos los PR del repositorio.

La firma de fallos es una huella gruesa de workflows fallidos completos; no prueba identidad de causa raíz ni aplica reintentos automáticamente. Aún no se persiste ni compara historial operacional. La consulta puede coincidir con jobs pendientes, que se reflejan como no verificados; el snapshot no es atómico para todos los recursos. Se publica JSON saneado con IDs, SHA y estados, no logs, nombres de revisores ni tokens. El workflow del PR usa su propio código y un GITHUB_TOKEN de solo lectura, no secretos externos; no es una autoridad independiente. Los datos no autorizan cierre de tareas, merge o despliegue. Siguiente fase: consumidor de evidencia verificable y política independiente de la rama examinada.

## R4 — Engineering Control en HypenOS

Ruta `/control/engineering/`, enlazada desde el shell Ecosystem. Piloto fijo del PR #504, solo workspace hypenosys con sesión y membresía verificadas mediante los métodos existentes. Sin cambios de autenticación ni acceso a tareas. GET públicos sin token a GitHub para identidad y checks del HEAD actual; límites de API, datos incompletos y cambios de snapshot se muestran como no verificados. Los siete checks conocidos son informativos, no equivalen a R3 ni a branch protection. La captura pública `assets/data/engineering/pilot-snapshot.json` contiene exclusivamente informes saneados extraídos de los logs reales de jobs exitosos de R3, con SHA, run, job y fecha. No es telemetría continua: actualización manual/versionada por ahora. La interfaz compara base/head y siempre etiqueta los datos históricos; no los sustituye por datos de ejemplo. No hay acceso a secretos, descargas de ZIP de Actions, escritura en GitHub ni autorización de merge. Pruebas UI usan fixtures de red aisladas para simular errores y cambios; la captura real es la misma que consume el navegador. El control de sesión del navegador no es ACL de servidor sobre datos públicos. La fuente real de CI sigue siendo GitHub.

## R5 — Collective Learning (piloto)

Registro versionado de fuentes reales, derivación determinista de lecciones propuestas y consultas de contexto para Paco, BoinaBot y otros roles. Ver [contrato y uso](learning/README.md). No se promueven políticas automáticamente, ni se atribuyen causas o incidencias independientes a revisiones del mismo PR. Persistencia en Git; actualización manual revisada y artefactos generados por CI. No hay integración automática con los agentes.

## R6 — Dynamic Reviewers (recomendaciones)

`node engineering/review-route.mjs PR_NUMBER BASE_SHA HEAD_SHA` recomienda especialistas desde objetos Git y merge-base único; rutas reales, estado, tamaño, binarios, borrados y heurísticas acotadas en líneas añadidas/eliminadas. Reutiliza `route` y `surfacesFromPaths` upstream sin elegir sus proveedores/modelos; añade especialistas de datos, infraestructura y gobierno y contextualiza con lecciones propuestas R5. Los renombres se representan como borrado/adición para no perder la superficie antigua. Los informes solo exponen recuentos, superficies y motivos predefinidos, no rutas ni texto. Archivos desconocidos, binarios y cambios de tipo escalan; errores o ambigüedad de lectura no generan recomendaciones falsas. No analiza semántica completa ni certifica cobertura de seguridad. Las pruebas usan repositorios Git temporales y CI analiza el diff real. No se asignan agentes, no se solicitan revisiones GitHub ni se conceden permisos; todo revisor queda sin asignar y no verificado. El workflow del PR ejecuta código de la rama y no es una política independiente. El CLI no autentica por sí mismo el número de PR, que CI obtiene del evento. No cambia la política piloto R3 ni el conjunto de checks R4.

## R7 — Benchmark de contratos Hypenosys

`node engineering/benchmark-contracts.mjs` evalúa escenarios sintéticos nuevos para los contratos R1–R6, con resultados adversariales y legítimos separados por familia. No modifica los casos originales ni suma métricas incompatibles. Consulta [alcance y ejecución](benchmark/README.md). Las pruebas usan Git temporal y archivos históricos reales como datos de entrada; no ejecutan agentes ni acreditan seguridad operacional. CI genera un scorecard JSON y falla ante cualquier desviación o error. La revisión independiente y la integración/despliegue siguen pendientes.

## Engineering Control — extensión visual R5–R7

La vista incluye lecciones propuestas filtrables por agente y superficie, recomendaciones de especialistas sin asignar y scorecard de contratos sintéticos. Captura adicional versionada `assets/data/engineering/extended-snapshot.json` extraída de logs exitosos de R7 (runs 49039443183, 49039443148, 49039443254); cada informe conserva HEAD y origen. Se contrastan identidad, referencias, coherencia de resultados y ausencia de autorización; no son firmas ni telemetría continua. El listado de checks en vivo incluye los doce nombres del piloto. Sin cambios en autenticación ni operaciones de escritura. Para probar localmente: `bundle exec jekyll serve --host 127.0.0.1 --port 4000` y abrir `/control/engineering/`; requiere sesión Hypenosys y configuración local compatible. Las pruebas Playwright usan sesiones de prueba aisladas, no acreditan acceso real en producción.

## Integración operativa — exportación de evidencias

Engineering Control permite copiar o descargar un contrato JSON dirigido a Paco o BoinaBot. Revalida ambas capturas, separa referencias históricas y checks vivos, incluye solo lecciones pertinentes por rol (sin prosa de instrucciones), identificadores y procedencia. Consulta de inventario por `fetchTasksWithDualRead('hypenosys', false)` después de validar membresía: solo coincidencias explícitas de workspace, repositorio y URL exacta del PR son candidatos; ningún enlace acredita autoridad o cierre. Inventario no accesible se marca no verificado. Sin entrega automática, identidad remota, escritura, ejecución o aprobación; el usuario debe transferir el JSON al agente. El piloto sigue fijado al PR 504. Las pruebas de navegador son aisladas, no un acceso autenticado real.

## Integración operativa — canal pull para agentes

`node engineering/handoff.mjs paco` / `node engineering/handoff.mjs boinabot` generan el mismo contrato de exportación desde las capturas archivadas, sin depender de navegador, red o credenciales. CI publica ambos JSON como artefacto `engineering-agent-handoff`, con logs consultables por GitHub MCP. Consulta [protocolo y límites](handoff/README.md). No se ha verificado un canal de envío autenticado a los agentes; no hay acuse ni ejecución, y las referencias a tareas y el estado vivo se marcan no verificados en esta modalidad.
