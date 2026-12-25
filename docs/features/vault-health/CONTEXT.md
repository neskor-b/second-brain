---
status: Living
updated_at: "2026-12-24"
---

# Domain Context — vault-health

## Glossary

- Owner — the single person who owns the vault and approves every write to it. NOT the agent (which only proposes and carries out).
- Vault — the folder of Markdown notes that is the source of truth. NOT the search index, which is derived from it.
- Proposal — the short list of intended writes and their reasons that the Owner approves first; for a change to an existing note it includes the affected text and its replacement. NOT the health report, which only states what was found.
- Health check — the read-only pass over the vault that finds orphan notes and broken links. NOT a learning review, and NOT the check step of vault setup.
- Health report — what the health check tells the Owner. NOT a proposal; it changes nothing.
- Orphan note — a note that links to no note and that no note links to. NOT a note that merely lacks incoming links.
- Broken link — a link inside a note whose target note, file, heading or block cannot be found. NOT a web address, and NOT an ambiguous link.
- Ambiguous link — a link whose name fits more than one file in the vault. NOT a broken link: a target exists, but which one is unclear.
