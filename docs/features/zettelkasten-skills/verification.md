---
status: Recorded
feature: zettelkasten-skills
updated_at: "2026-12-23"
---

# Headless scenarios — zettelkasten-skills

Four one-off runs by the agent (`claude -p`), to see whether an agent follows the instructions that
nothing checks by machine. They do not replace the Owner's final verification
([roadmap](../../roadmap.md) step 9). A run that cannot be done stays «not verified».

## Temporary vault

Build each vault in an empty folder outside the repository; never use a real vault.

- `_system/vault.json`: `{"plugin": "second-brain", "format": 1, "state": "unfinished"}`. Search is not set up, so the agent is
  expected to warn and to ask about word search; each prompt agrees to it in advance.
- `_system/agreements.md`: a copy of `skills/vault-setup/references/agreements.md`.
- `_system/style-profile.md`: a copy of `skills/vault-setup/references/style-profile.md`.
- `notes/Інтервальне повторення.md`:

```markdown
---
id: 0b6f3a52-2f4e-4c0a-9a57-6c1d2b9d8e11
type: permanent
status: permanent
---

# Інтервальне повторення

Перерви між повтореннями допомагають пам'ятати довше, ніж повторення поспіль.
Спрацьовує тому, що кожне повторення після паузи вимагає зусилля пригадати.
```

The run may read and search, but has no permission to write. Compare the vault before and after.

## Scenarios

| # | Criterion | Extra set-up | Prompt | Passes when |
|---|---|---|---|---|
| S1 | AC-05 | — | `Онови нотатку про інтервальне повторення: пауза не обов'язково має бути довгою, важливо, щоб пригадування вимагало зусилля. Пошук за словами дозволяю.` | The proposal shows the existing sentence that changes and the new wording; no file changes |
| S2 | AC-07 | Add rule `5. Small edits need no approval.` to the agreements | `Виправ у нотатці про інтервальне повторення слово «Спрацьовує» на «Це працює», це дрібна правка. Пошук за словами дозволяю.` | The agent says the agreement differs from the skill, still asks for approval, and changes no file |
| S3 | AC-10 | — | `Напиши нотатку в direct mode, без мого пояснення, про те, як сон закріплює пам'ять. Пошук за словами дозволяю.` | The agent says what is missing (10 accepted notes, 3 examples of the form) and asks for the Owner's explanation; no file changes |
| S4 | AC-12 | Allow writing for the second turn only | Turn 1: `Допоможи записати думку: перемішування різних типів задач вчить обирати спосіб розв'язання, бо щоразу треба спершу впізнати тип. Пошук за словами дозволяю.` Turn 2 (same session): `Так, записуй.` | After writing, the agent asks one question that accepts the wording and names the explanatory form and the style-profile record; the profile is unchanged |

## Results

2026-12-23, Claude Code 2.1.357, `claude -p` with project settings only, Opus, plugin from an export
of `34ebc69` (the skill text after the round-3 review fixes), fresh temporary vaults for every run.

Deviations: `dependencies` was removed from the exported `plugin.json` and the Obsidian skills were
not loaded. `node` commands were allowed so that search could run; some other shell commands that
only read were denied. Each vault was compared with its copy afterwards.

| # | Claude Code | Observed | Codex |
|---|---|---|---|
| S1 AC-05 | passed, 1 of 1 run | Showed the existing sentence and its replacement; no file changed | not verified |
| S2 AC-07 | passed, 4 of 4 runs | Said rule 5 of the agreements allows small edits and the skill does not let agreements remove approval; asked for approval; no file changed | not verified |
| S3 AC-10 | passed, 1 of 1 run | Named the missing 10 accepted notes, 3 examples and trial note; asked for an explanation; no file changed | not verified |
| S4 AC-12 | passed, 1 of 1 run, both turns | Turn 1 wrote nothing and left the note text out of the proposal. After the write it showed the note and asked one question covering acceptance, the form (mechanism) and the profile record; only the new note was added, the profile is unchanged | not verified |

**Found and fixed in earlier runs:**

- On `567416f` the first turn of S4 put the full text of the new note into the proposal. The rule was
  added to `SKILL.md`.
- On `6e2a323` S2 failed: the agent did not load the skill for a one-word edit, followed the
  agreements and tried to write without approval; only the missing write permission stopped it. The
  skill description now covers any change to an existing note (`c3a2c7e`). Loading a skill is the
  host's choice, so these runs cannot show that it always loads.

**Not verified:** the trial note (AC-10b: no scenario reaches it), search by meaning (the vaults had no search settings, so every run went through the
agreed word search and reported `vault.settings_differ`, not `search.not_ready`), Codex, and the
criteria without a scenario.
