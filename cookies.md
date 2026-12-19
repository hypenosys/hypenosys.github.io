---
layout: default
title: Política de cookies
permalink: /cookies/
---
# Política de cookies

Esta política cubre la web de Hypenosys y su entorno DEV. Guardamos tu elección en el navegador. Matomo es opcional: puedes aceptar o rechazar en el primer aviso y cambiar tu decisión desde **Preferencias de privacidad** en el pie. Consulta la [política de privacidad]({{ '/privacidad/' | relative_url }}) para más información sobre los tratamientos.

| Nombre | Titular | Finalidad | Duración |
|---|---|---|---|
| `hypenosys_consent_v1` (localStorage) | Hypenosys | Recordar la decisión | La elección deja de aplicarse a los 365 días. Si está caducada al volver a entrar, se descarta y se vuelve a pedir la preferencia. |
| `_pk_id.*` | Matomo / Hypenosys | Identificador estadístico opcional | Depende de la configuración efectiva de Matomo; pendiente de auditoría |
| `_pk_ses.*` | Matomo / Hypenosys | Sesión estadística opcional | Pendiente de verificar en la configuración real y en el navegador. |

| `mtm_consent_removed` | Matomo / Hypenosys | Marca de retirada observada en DEV; no es una cookie de medición de visitas | Su duración efectiva en producción está pendiente de verificación. |

**Cómo retirar la analítica:** abre «Preferencias de privacidad» en el pie, desactiva «Analíticas y Estadísticas (Matomo)» y guarda los cambios. También puedes pulsar «Rechazar». La retirada no borra las visitas que ya se registraron.

**Servidor Matomo:** `matomo.hypenosys.com`, autoalojado. El borrado automático semanal está configurado para registros de visitas de más de 30 días e informes agregados de más de 12 meses. Estos plazos no son la duración de las cookies. La [política de privacidad]({{ '/privacidad/' | relative_url }}) explica el enmascaramiento parcial de IP y el alcance de la información sobre proveedores.

La guía de la AEPD de enero de 2024 contempla una posible exención condicionada para determinadas mediciones de audiencia. Hypenosys **no se acoge a ella** y mantiene consentimiento previo.
