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
