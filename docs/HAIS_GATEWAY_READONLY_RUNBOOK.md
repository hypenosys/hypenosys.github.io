# HAIS — read-only gateway acceptance runbook

Status: design / evidence only. No infrastructure changes authorized by this document.

## Observed baseline

- Web develop: 1b7d9b1f192d53ab9e05f4511e316c63a4901abe; Pages deploy 49038901834 success.
- Backend develop: 17439394509278c0a4dfa477e21576191fc56f1d; HAIS PR #33 head 0bcec8ef808362a1fcdd8a64ac0c9d4a9baef885 has CI success and real batched BdE success.
- Web PR #506 adds numeric table; initial Playwright passed. Latest revision requires CI.
- GitHub Actions 49039533813 reports FRED_DEV_HTTP=404 and BDE_BATCHED_PRODUCTION_ADAPTER=PASS.
- Web has Pages Functions for Anthropic, not /api/hais. Deployment workflow publishes Jekyll site and existing functions. HAIS compose binds 127.0.0.1:8080; FastAPI app exposes health, market routes, concurrency and PAPER estimate without mounting the session integration. RBAC library denies by default, but that does not protect routes without dependencies.

## Required decisions by infrastructure owner

Confirm actual staging HAIS host, deployment mechanism, trusted identity provider (session integration vs explicitly approved alternate), tenant/role source, authorized clients, service authentication between edge and origin, and rate-limit policy. Never use public client headers as trusted identity. Verify per-series reuse rights before public redistribution. Do not copy tokens to frontend, repository, logs or issue comments.

## Recommended boundary

Browser same-origin HTTPS -> authenticated Pages Function -> protected staging origin -> allowlisted market GET handlers -> fixed upstreams.
Only map exact paths for GET /v1/market/catalog, /v1/market/crypto, /v1/market/treasury and /v1/market/treasury/es. Deny POST, other paths, query parameters, arbitrary URLs, cross-origin requests and unexpected redirects. Validate auth at the protected boundary and origin; enforce RBAC and tenant rules according to approved identity contract. No generic reverse proxy, no browser token passthrough to upstream providers. Preserve local-only backend binding and avoid exposing PAPER, concurrency or auth internals. Use no-store responses, explicit errors and bounded deadlines/body sizes. Configure rate limiting and audit without sensitive data.

## Acceptance matrix

| Test | Expected |
|---|---|
| Anonymous valid market route | 401 JSON, not redirect or HTML |
| Authenticated but unauthorized user | 403 |
| Unknown route, method or query | rejected without upstream call |
| Authorized market read | 200 OBSERVE, schema/source/date checks |
| Origin unavailable or invalid upstream | explicit 502/503, no fabricated values |
| Cross-origin, path traversal, spoofed identity, replay | rejected |
| Cache / rate limit | bounded, no cross-tenant exposure |
| Browser | same-origin, no client secrets, actual data or explicit unavailable |
| Nonmarket and LIVE endpoints | unreachable via market proxy |

## Read-only diagnostics

From the intended staging host, once deployment is authorized:
```bash
docker compose ps
curl --fail-with-body --max-time 10 http://127.0.0.1:8080/health
curl --fail-with-body --max-time 15 http://127.0.0.1:8080/v1/capabilities
# After PR #33 is merged and deployed; local smoke only, not public auth proof.
curl --fail-with-body --max-time 15 http://127.0.0.1:8080/v1/market/treasury/es
```
From outside, anonymous HTTP status only:
```bash
for path in treasury treasury/es crypto catalog; do
  curl -sS --max-time 15 -o /dev/null -w "%{http_code} $path\n" \
    "https://dev.hypenosys.com/api/hais/v1/market/$path"
done
```

Record commit/image digest, timestamps, HTTP status, safe schema validation and provider observation dates. Authenticated E2E must use approved credentials without logging them. Never treat a Pages build, anonymous 401 or local 200 as proof of authenticated E2E. Task #900042 remains Pending; #900039/#900040 stay In Review; #900043 stays Working. PAPER-only.
