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
