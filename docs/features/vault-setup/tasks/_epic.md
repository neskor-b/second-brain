# Epic — vault-setup

> **Spec:** [spec.md](../spec.md) · **Design:** [sad.md](../sad.md) · **CLI contract:** [cli.md](../contracts/cli.md) · **ADRs:** [adr/](../adr/)

## Goal

The Owner gets from an empty folder to a vault ready for the first note in one guided run. A vault reported as ready really searches with the chosen model, and running setup again safely repairs it.

## Scope

- **In:** `scripts/vault.mjs`, `scripts/qmd.mjs` and `scripts/lib/`, the `vault-setup` skill, tests, the convention updates.
- **Out:** adopting a third-party vault, creating or processing notes, keeping search fresh after later writes, installing software or changing note application settings. No search command.

## Task map

```mermaid
flowchart LR
    T1[T1 probe-qmd-and-codex]
    T2[T2 vault-marker-state]
    T3[T3 search-settings-and-qmd-env]
    T4[T4 vault-plan]
    T5[T5 vault-apply]
    T6[T6 qmd-check]
    T7[T7 qmd-download-rebuild]
    T8[T8 qmd-trial]
    T9[T9 starting-agreements-and-style-profile]
    T10[T10 vault-setup-skill]
    T11[T11 end-to-end-tests]
    T12[T12 docs-and-host-verification]
    T1 --> T3
    T2 --> T4
    T3 --> T4
    T4 --> T5
    T2 --> T6
    T3 --> T6
    T6 --> T7
    T7 --> T8
    T5 --> T10
    T8 --> T10
    T9 --> T10
    T5 --> T11
    T8 --> T11
    T10 --> T12
    T11 --> T12
```

## Tasks

See [tracker.md](./tracker.md) for status. Machine contract: [tasks.json](../tasks.json).

| # | Task | Layer | Blocked by | DoD (short) |
|---|---|---|---|---|
| T1 | [Probe the QMD and Codex facts that setup depends on](probe-qmd-and-codex.md) | docs | — | FINDINGS.md and a QMD-written index.yml sample record every probed fact with the command and output |
| T2 | [Add the vault marker and vault detection library](vault-marker-state.md) | domain | — | `tests/vault-state.test.mjs` passes |
| T3 | [Generate the search settings and run QMD only inside an accepted vault](search-settings-and-qmd-env.md) | infra | T1 | settings and environment tests pass, including «QMD not started on a differing file» |
| T4 | [Add the read-only `vault.mjs plan` command](vault-plan.md) | app | T2, T3 | plan cases pass and leave each folder byte-identical |
| T5 | [Add `vault.mjs apply` with marker-first repair](vault-apply.md) | app | T4 | apply tests pass: marker first, idempotent, nothing of the Owner's changed |
| T6 | [Add `qmd.mjs check` for prerequisites, models and index](qmd-check.md) | ports | T2, T3 | check tests pass for every prerequisite and index value, with no write |
| T7 | [Add `qmd.mjs download` and `rebuild`](qmd-download-rebuild.md) | ports | T6 | download and rebuild tests pass, including failure and progress |
| T8 | [Add `qmd.mjs trial`, the only command that writes `ready`](qmd-trial.md) | ports | T7 | trial tests pass for ready and all seven errors; no sample left |
| T9 | [Write the starting vault agreements and style-profile skeleton](starting-agreements-and-style-profile.md) | docs | — | `tests/skill-references.test.mjs` passes |
| T10 | [Write the `vault-setup` skill that runs check, propose, apply, prove, report](vault-setup-skill.md) | wiring | T5, T8, T9 | validate and skeleton test pass; one run reaches ready, a declined run changes nothing |
| T11 | [Add real-QMD end-to-end tests for search scope, repair and self-containment](end-to-end-tests.md) | tests | T5, T8 | end-to-end test passes, not skipped, on the owner's Mac |
| T12 | [Update the project conventions and verify timing in both hosts](docs-and-host-verification.md) | docs | T10, T11 | verification.md records both hosts and the timings; `npm run check` passes |

## Risks / Hard rules

- 0 notes, agreements or style profiles changed or removed; 0 files removed (spec §6). The plugin's own trial sample and index are outside that count.
- QMD runs only through `scripts/qmd.mjs`, only on a settings file identical to the generated one (sad §11).
- Only a passed trial writes `ready` (ADR-0003).
- Size S expects 2 to 5 pull requests; these 12 tasks are reviewable changes that can be grouped when opening them.

## Choices made in this breakdown

- File names: `_system/agreements.md`, `_system/style-profile.md` (API sync report OQ-2).
- Marker keys: `plugin`, `format`, `state`.
- Trial sample name: `notes/second-brain-trial-<uuid>.md`.
- Stated download size: about 2.6 GB, as measured in sad §8. Spec §8 and the API sync report OQ-1 still mention 2.9 GB.
