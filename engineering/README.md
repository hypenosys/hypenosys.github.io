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
