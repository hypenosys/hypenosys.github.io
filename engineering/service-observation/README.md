# Service observation contract — phase 0, candidate

Tracking: Hypenosys tasks #88 (contracts/ACL), #90 (Mission Control), #97 (telemetry) and #99 (acceptance). Related #109 (central identity). Do not close those tasks based on this module.

## Decision and scope

Service health is evidence, not authority to change tasks, provision users, grant access, or deploy. Do not equate transport, authenticated read, functional read, or isolation tests. No shared identity broker or network path is assumed. The first adapter is only the sanitized LabDeck local probe contract. No other adapter is enabled. No actual observations are stored here.

`projectLabDeck(report, trustedServerClockMs)` accepts the exact v1 local probe output, strips no unknown fields (rejects the entire observation instead), bounds probe duration, checks readiness invariants and distinguishes failure, degradation and unknown. UTC timestamp must not be in the future; a conservative 12-second display lease runs from estimated probe start. Expiry is a presentation limit, not a guarantee of upstream freshness, and the consumer must re-evaluate it at read/render time. A credential error lacks observation time and remains unknown. No browser data, historical screenshot or self-declared scope can authorize a reading.

## Required gateway boundary (NOT implemented)

- Default deny until server-side authenticated stable issuer/subject, current accepted membership and explicit service-observation permission are validated. Scope initially only Hypenosys workspace; no access via login, frontend role, query parameter or possession of a service credential alone. Recheck authorization before return; cross-org and revoked principals denied. Do not forward browser bearer tokens to service hosts.
- Fixed server-owned adapters; no caller URL/path/headers. Authenticate adapter transport and verify identity/receipt independently; an untrusted JSON document is not a trusted observation. No arbitrary command execution, generic proxy, secrets, raw payloads, private URLs, network topology, contact IDs or public artifacts. Keep source credentials separate from viewer/session credentials; existing service tokens stay at source.
- Private same-origin read endpoint only after actual authentication and network placement are reviewed. Bound execution, no redirects, no public cache, no-store, bounded response, per-principal limits; independent adapter failures return unknown/degraded, not global success. Do not create a second SSO authority. No automatic remediations, mutations or task completion.
- Remaining decision: operator-confirmed gateway host, service-to-service transport, source identity proof, viewer issuer/audience and revocation enforcement. Do not enable until #88/#109 security conditions are satisfied or an explicitly approved narrower access design exists.

## Acceptance

Local unit tests validate structure and expiry; test fixtures are synthetic and never a runtime source. Separate gates: authorized real two-session reads; unauthenticated/unauthorized/cross-workspace/revoked access; wrong source identity; stale and clock drift; network failure; no secret exposure; observed data agrees with actual source; rollback disables access. Other service adapters must be independently reviewed and scoped. No deployment, feature flag or frontend connection in this PR.

## Candidate viewer identity adapter (not wired)

`github-viewer.cjs` offers a narrowly scoped alternative for review: only a personal GitHub bearer and fresh server-side `GET /user` plus `GET /user/memberships/orgs/hypenosys`, requiring active membership, matching immutable user and pinned organization IDs, and a separate explicit allowlist for service-observation:read. It denies missing configuration, other workspaces, redirects, provider errors, and permission removed during the lookup. No token reaches an adapter or response. The operator must supply an authoritative, current policy reader; no default principals are included. GitHub token scopes and organization policy must permit the membership endpoint; do not broaden an existing token automatically. Official contract: https://docs.github.com/en/rest/orgs/members#get-an-organization-membership-for-the-authenticated-user .

This is not a session broker, OAuth client, or proof of token audience binding to Hypenosys. It is an isolated candidate for a narrower pilot, not approval of that approach. A production route still needs an approved session/credential strategy, rate limits, source authentication and a recheck immediately before returning observations. Policy and provider failures fail closed. No route, deploy or config is added by this change.

## Composition candidate (not wired)

`reader.cjs` composes the existing GitHub viewer and LabDeck projection modules. A trusted server supplies a current policy reader and a fixed authenticated LabDeck source adapter. The reader authorizes before calling the source, passes only a cooperative abort signal (never viewer credentials), reauthorizes the same numeric subject, issuer, workspace and permission after source completion, then applies expiry against the receiving clock. Unknown/expired observations return a sanitized 503 and denied viewers a sanitized 403; valid degradation is preserved. These are internal status/body values, not an HTTP endpoint. The adapter callback is not proof of authenticated transport; that must be implemented and reviewed separately. Cooperative cancellation is not a hard deadline; a deployed process must enforce a total request deadline and per-principal limits. This does not create a durable policy or provide atomic revocation with the external provider. Session/audience binding, transport authentication, no-store headers, deployment and real two-session acceptance remain separate gates. Tests use synthetic dependencies only.
