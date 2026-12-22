---
id: T28
title: "Report progress during a rebuild and a trial on a vault with notes"
layer: "docs"
deps: ["T27"]
blocks: []
acs: []
files_hint: ["skills/vault-setup/SKILL.md"]
owner: "neskor"
status: "done"
step: "COMMIT"
---

# T28 — Report progress during a rebuild and a trial on a vault with notes

Follow-up from the review, findings 3 and 4: [_review/review-2026-12-22-round-4.md](../_review/review-2026-12-22-round-4.md).

## Definition of Done

The skill sends a rebuild and a trial to the background, with the download's reporting rule, unless the vault holds only a few notes (spec §6 Visibility).
