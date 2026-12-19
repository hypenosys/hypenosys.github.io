# Collective Learning — evidence register

The versioned sources file is the persistence layer, not a mutable agent memory database. It contains four sanitized report records extracted from the original GitHub Actions logs of successful jobs, with run/job identity and execution HEAD corroborated against the API. Observation reports carry their original base SHA; benchmark reports do not establish a base SHA. GitHub's nested pull_requests metadata on older runs can reflect the current PR head; it is not historical SHA proof.

Run from repository root with Node 22:

- `node engineering/learning.mjs`: deterministic advisory ledger.
- `node engineering/learning.mjs --role paco`
- `node engineering/learning.mjs --role boinabot --surface dependencies`

The fixed catalog maps evidence to bounded, authored suggestions. Unknown signals remain in versioned sources, not automatically converted to lessons. Repeated jobs are deduplicated and conflicting records rejected. Three revisions of one PR are not three independent incidents; recurrence is across revisions only. Root causes, actual responsible agent and human authority are not established. Roles are intended recipients, not authors or blame. Benchmark gaps are synthetic; observations are unclassified. Regression references point to existing test files, not proof of new independent regressions.

Updating sources requires a reviewed Git change. Source hashes provide local integrity/provenance, not signatures or live verification. Generated artifacts are ephemeral, sources persist in Git. All lessons remain proposed; promotion to policy requires a separate approved PR and independent authorization, not a counter threshold. No automatic task mutation, no agent prompt changes, no live ingestion, no deployment, no merge authority. Paco and BoinaBot briefs are available as artifacts/CLI outputs, not delivered to agents automatically. The pilot only covers this repository and PR #504.
