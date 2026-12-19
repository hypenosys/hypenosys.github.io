'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (file) => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
const index = read('index.html');
const nav = read('assets/javascript/global-header.js');
const privacy = read('privacidad.html');
const cookies = read('cookies.md');
const legal = read('aviso-legal.md');
const consent = read('assets/javascript/analytics-consent.js');
const css = read('assets/css/consent.css');
const headers = read('_headers');

assert.match(index, /<html lang="es">/, 'homepage language');
assert.match(index, /<main id="contenido"/, 'semantic main landmark');
assert.match(index, /<h1 id="hy-title"[^>]*>\s*<span class="sr-only">Hypenosys<\/span>/, 'accessible text heading');
assert.match(index, /id="mision"/);
assert.match(index, /id="proyectos"/);
assert.match(index, /id="documentacion"/);
for (const anchor of ['#mision', '#proyectos', '#documentacion']) {
  assert.ok(index.includes('href="' + anchor + '"'), 'homepage should link ' + anchor);
}
assert.match(index, /Personas y agentes de IA trabajando en equipo, con responsabilidades claras y resultados verificables/);
assert.match(index, /qué cambió, qué pruebas se hicieron y quién revisó el resultado/);
assert.match(index, /Las personas responsables fijan los permisos/);
assert.match(index, /coordinación automática entre agentes sigue en pruebas/);
assert.match(index, /HypenOS es el tablero donde organizamos el trabajo de personas y agentes/);
const primaryActions = index.match(/<nav class="hy-actions"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
assert.ok(primaryActions, 'homepage primary actions');
assert.deepEqual([...primaryActions.matchAll(/<a\b[^>]*>([^<]+)<\/a>/g)].map(([, label]) => label), [
  'Ver el tablero', 'Explorar proyectos', 'Ir a la comunidad', 'Cómo contribuir',
]);
assert.match(primaryActions, /class="hy-action hy-action-primary" href="\{\{ '\/dashboard\.html' \| relative_url \}\}" aria-describedby="hy-dashboard-access"/);
assert.match(index, /id="hy-dashboard-access"[^>]*>Algunas vistas requieren iniciar sesión\./);
assert.match(primaryActions, /href="https:\/\/community\.hypenosys\.com\/"/);
assert.match(index, /HypenOS · Tablero en desarrollo/);
assert.match(index, /THE MACHINE · Investigación documental[\s\S]*?preimplementación: no es software operativo/);
assert.match(index, /HAIS · Demo de simulación[\s\S]*?PAPER con dinero ficticio\. No envía órdenes reales ni gestiona dinero/);
const title = index.match(/<title>([^<]+)<\/title>/)?.[1];
const description = index.match(/<meta name="description" content="([^"]+)">/)?.[1];
assert.ok(title?.includes('Hypenosys') && title.includes('software e IA'));
assert.ok(description?.includes('personas y agentes') && description.includes('resultados verificables'));
assert.ok(index.includes('<meta property="og:title" content="' + title + '">'));
assert.ok(index.includes('<meta property="og:description" content="' + description + '">'));
const siteIdentity = JSON.parse(index.match(/<script type="application\/ld\+json">\s*([^<]+)<\/script>/)?.[1]);
assert.deepEqual(siteIdentity, {
  '@context': 'https://schema.org', '@type': 'WebSite', name: 'Hypenosys', url: 'https://hypenosys.com/',
});
assert.match(index, /github.com\/hypenosys\/the_machine/);
assert.match(index, /name="twitter:card"/);
assert.match(index, /property="og:image"/);
assert.match(index, /<link rel="canonical" href="https:\/\/hypenosys.com\/"/);
assert.match(nav, /gh-skip-link/);
assert.match(nav, /gh-nav-item:focus-within \.gh-dropdown-content/);
assert.match(nav, /<button type="button" class="gh-dropdown-toggle">Plataforma/);
assert.match(nav, /href="\/#mision"/);
assert.match(nav, /href="\/#proyectos"/);
assert.match(privacy, /El gestor de consentimiento está diseñado/);
assert.doesNotMatch(privacy, /no se envían datos antes de obtener tu consentimiento explícito/i);
assert.match(privacy, /inventario de flujos debe auditarse por separado/);
assert.match(cookies, /configuración real/);
assert.match(legal, /Actualmente, la web del proyecto no constituye una actividad económica/);
assert.match(legal, /En estas condiciones, no resulta aplicable[\s\S]*?artículo 10 de la Ley 34\/2002/);
assert.match(legal, /Este criterio se revisará si cambia la actividad del sitio/);
assert.match(legal, /Esto no afecta a las obligaciones de protección de datos personales/);
assert.match(legal, /Axel Fernández Curros[\s\S]*?mailto:axel@hypenosys\.com/);
assert.match(privacy, /Responsable: Axel Fernández Curros[\s\S]*?mailto:axel@hypenosys\.com/);
assert.match(consent, /'hypenosys.com': '1'/);
assert.match(consent, /'dev.hypenosys.com': '2'/);
assert.match(consent, /if \(!MATOMO_SITE_ID\)/);
assert.match(consent, /_paq\.push\(\['requireConsent'\]\)/);
assert.match(css, /prefers-reduced-motion: reduce/);
assert.match(css, /min-height: 44px;/);
assert.match(headers, /X-Content-Type-Options: nosniff/);
assert.match(headers, /Referrer-Policy: strict-origin-when-cross-origin/);
// Exercise the real consent script with isolated storage and a recording DOM.
const vm = require('node:vm');
const now = Date.UTC(2026, 11, 18);
const choiceKey = 'hypenosys_consent_v1';
const maxAge = 365 * 24 * 60 * 60 * 1000;
const encoded = (analytics, updatedAt) => JSON.stringify({ version: 1, analytics, updatedAt });
function consentFixture(stored, hostname = 'dev.hypenosys.com') {
  const values = new Map(stored === undefined ? [] : [[choiceKey, stored]]);
  const scripts = [];
  let bannerVisible = true;
  const root = {
    console, Date: { now: () => now }, location: { hostname },
    localStorage: {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: key => values.delete(key),
    },
    document: {
      readyState: 'complete',
      getElementById: id => id === 'hy-consent-banner'
        ? (bannerVisible ? { remove: () => { bannerVisible = false; } } : null)
        : {},
      querySelectorAll: () => [],
      getElementsByTagName: () => [],
      createElement: tag => ({ tag, remove() {} }),
      head: { appendChild: el => { if (el.tag === 'script') scripts.push(el); } },
    },
  };
  root.window = root;
  vm.runInNewContext(consent, root);
  return { root, scripts, values };
}
for (const invalid of [undefined, encoded(false, now), encoded(true, now - maxAge),
  encoded(true, now + 1), '{"version":1,"analytics":true}', encoded('true', now)]) {
  const { root, scripts } = consentFixture(invalid);
  assert.deepEqual(scripts, [], 'no Matomo script without valid acceptance');
  assert.ok(!root._paq?.some(call => call[0] === 'trackPageView'));
}
assert.equal(consentFixture(encoded(true, now - maxAge)).values.has(choiceKey), false);
assert.equal(consentFixture(encoded(true, now - maxAge + 1)).scripts.length, 1);
assert.deepEqual(consentFixture(encoded(true, now), 'example.invalid').scripts, []);
const lifecycle = consentFixture(undefined);
lifecycle.root.HypenosysConsent.acceptAnalytics();
assert.equal(lifecycle.scripts.length, 1);
assert.equal(lifecycle.root.HypenosysConsent.getConsentState().analytics, true);
lifecycle.root.HypenosysConsent.rejectAnalytics();
assert.equal(lifecycle.root.HypenosysConsent.getConsentState().analytics, false);

// Model the startup priority relevant to Matomo 5.14.3's applyFirst and
// capture outgoing pageviews instead of contacting the server.
function finishTracker({ root, scripts }) {
  const calls = [];
  let pageviews = 0;
  let consentGiven = false;
  let analyticsCookies = false;
  const supported = new Set(['setTrackerUrl', 'setSiteId', 'requireConsent', 'setConsentGiven',
    'forgetConsentGiven', 'deleteCookies', 'trackPageView', 'enableLinkTracking']);
  const apply = ([name]) => {
    assert.ok(supported.has(name), `Unsupported tracker method: ${name}`);
    calls.push(name);
    if (name === 'setConsentGiven') consentGiven = true;
    if (name === 'requireConsent' || name === 'forgetConsentGiven') consentGiven = false;
    if (name === 'trackPageView' && consentGiven) { pageviews++; analyticsCookies = true; }
    if (name === 'deleteCookies') analyticsCookies = false;
  };
  const priority = ['setTrackerUrl', 'setSiteId', 'enableLinkTracking', 'requireConsent', 'setConsentGiven'];
  const pending = Array.from(root._paq);
  for (const name of priority) pending.filter(command => command[0] === name).forEach(apply);
  pending.filter(command => !priority.includes(command[0])).forEach(apply);
  root._paq = { push: apply };
  scripts.at(-1).onload?.();
  return { calls, pageviews: () => pageviews, analyticsCookies: () => analyticsCookies,
    hasConsent: () => consentGiven };
}

const freshAccept = consentFixture(undefined);
freshAccept.root.HypenosysConsent.acceptAnalytics();
const acceptedTracker = finishTracker(freshAccept);
assert.equal(acceptedTracker.pageviews(), 1, 'first accept records a pageview without reload');
assert.equal(acceptedTracker.analyticsCookies(), true);
assert.doesNotThrow(() => freshAccept.root.HypenosysConsent.rejectAnalytics(), 'withdrawal works on the served tracker API');
assert.equal(acceptedTracker.hasConsent(), false, 'withdrawal stops tracking immediately');
assert.equal(acceptedTracker.analyticsCookies(), false, 'withdrawal clears cookies without a reload');
assert.equal(freshAccept.root.HypenosysConsent.getConsentState().analytics, false);
assert.deepEqual(acceptedTracker.calls.slice(-2), ['forgetConsentGiven', 'deleteCookies']);

const previouslyRejected = consentFixture(encoded(false, now));
previouslyRejected.root.HypenosysConsent.acceptAnalytics();
assert.equal(finishTracker(previouslyRejected).pageviews(), 1, 'changing rejection works in the same document');

const withSavedConsent = consentFixture(encoded(true, now));
assert.equal(finishTracker(withSavedConsent).pageviews(), 1, 'reload with valid acceptance records once');

const delayed = finishTracker(lifecycle);
assert.equal(delayed.pageviews(), 0, 'withdrawal during download must not send a pageview');
assert.ok(!delayed.calls.includes('trackPageView'), 'withdrawal must not even queue a pageview');
assert.deepEqual(delayed.calls.slice(-2), ['forgetConsentGiven', 'deleteCookies']);
lifecycle.root.HypenosysConsent.acceptAnalytics();
assert.equal(delayed.pageviews(), 1, 'accept after a withdrawn load records once');
lifecycle.root.HypenosysConsent.rejectAnalytics();
lifecycle.root.HypenosysConsent.acceptAnalytics();
assert.equal(delayed.pageviews(), 1, 'no second pageview for the same document');
assert.equal(delayed.calls.filter(call => call === 'enableLinkTracking').length, 0, 'no automatic link listeners that can queue clicks after withdrawal');

const retry = consentFixture(undefined);
retry.root.HypenosysConsent.acceptAnalytics();
retry.scripts[0].onerror();
retry.root.HypenosysConsent.acceptAnalytics();
assert.equal(retry.scripts.length, 2, 'a new explicit acceptance can retry a failed load');
assert.equal(retry.root._paq.filter(call => call[0] === 'requireConsent').length, 1);
assert.equal(finishTracker(retry).pageviews(), 1);
lifecycle.root.HypenosysConsent.rejectAnalytics();
assert.deepEqual(consentFixture(lifecycle.values.get(choiceKey)).scripts, []);

const consentStyles = read('assets/css/consent.css');
assert.match(consentStyles, /\.hy-consent-btn-accept,\s*\.hy-consent-btn-reject\s*\{/);
assert.ok(consent.includes('href="/cookies/"'));
assert.match(cookies, /365 días/);
console.log('Site mission, transparency, accessibility and privacy contract: OK');
