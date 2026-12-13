# TC project reference picker — Hypenosys dev

Tasks #95 / #98. Companion TC PR: https://github.com/Axlfc/tc/pull/870.

Organization Hub and Task Flow open the TC-native authenticated project picker. TC filters the active project catalogue by accepted membership and returns a user-selected project ID only. Hypenosys accepts the message only from the opened window, exact TC dev origin, UUID nonce, schema and five-minute deadline, then rechecks its own team identity and workspace membership. Reloads, selection changes and workspace changes cancel the pending transfer. A received ID is a temporary reference, not a verified shared identity, membership grant or durable binding. Copying is explicit; nothing is written to the public task repository. Do not publish private IDs without authorization.

The separate TC catalogue and manual copy fallback remain available; the complete integration requires both dev deployments, authorized sessions and actual browser acceptance. Popup blocking/COOP may prevent cross-origin messages. No CORS, token forwarding to TC, import, event sync or task state mutation. The test popup is an isolated protocol fixture. Existing task external_links remain the explicit, declarative relation source. Full #98 requires the canonical identity and durable ACL/ledger dependencies.
