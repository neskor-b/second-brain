---
name: vault-setup
description: Create a new Second Brain vault or repair an existing one - layout, vault agreements, style profile and proven semantic search. Use when the user asks to set up, create, initialise, check or repair their Zettelkasten vault (for example "налаштуй сховище", "set up my vault", "fix vault search").
---

# Vault setup

Create or repair a vault in a folder the user chooses, and call it ready only after a trial search
has proven that the chosen model serves it. Speak and write in the user's language.

## Rules

- Change nothing before the user approves the proposal. A declined proposal ends the run: run no
  further command and write nothing.
- Never change or remove a note, or an existing agreements or style profile file.
- The scripts do the mechanics. Never run `qmd` yourself, and never create or edit
  `_system/vault.json` or `.qmd/` by hand.
- Any non-zero exit stops the run. Explain the message (`second-brain: <code>: <message>`) in plain
  language. Do not work around it. Lines starting `second-brain: progress:` are not errors.
- If the host's sandbox blocks a command, ask for the host's approval to run that same command. If it
  is not granted, report the vault as not ready.

## Commands

Scripts are relative to this skill's folder. Each prints one JSON object on success.

```bash
node "<skill-folder>/../../scripts/qmd.mjs" check|download|rebuild|trial "<vault>"
node "<skill-folder>/../../scripts/vault.mjs" plan|apply "<vault>" [--rewrite-settings]
```

`<vault>` is the chosen folder as an absolute path. If the user has not said which folder, ask; offer
the current one or a new one. Never use the plugin's own folder.

## The run

### 1. Check

Run `qmd.mjs check`. If `prerequisites.ok` is `false`, name each missing item with its `howToGet`,
say that nothing was changed, and stop. Install nothing.

Then run `vault.mjs plan`. It refuses a folder that has other content, lies inside another vault,
or has an unreadable marker: explain and stop.

### 2. Propose

Approval is needed if any of these holds:

- `create` is not empty;
- `settings.action` is not `none`;
- `agreements.exists` or `styleProfile.exists` is `false`;
- `models.missing` is not empty;
- `index` is `absent`, `unreadable` or `wrong_model`.

If none holds, this is a healthy vault: say so and go to step 6.

Otherwise show one short proposal with only what applies: the folder; the areas and files to create;
the change to hand-edited search settings (`settings.diff`, shown as it is: `-` lines go, `+` lines
are added); the models to download with their total size (`models.downloadBytes` in GB, about
2.6 GB for all three); the index to build or replace. Ask for approval and wait.

### 3. Apply

After approval run `vault.mjs apply`, even if only a download or rebuild was approved: it marks the
vault unfinished until the trial passes. Add `--rewrite-settings` only when `settings.action` was
`rewrite` and the user approved the shown change.

### 4. Write the missing system files

Only for a file the plan reported as missing, and only if it still does not exist:

- `_system/agreements.md` from [references/agreements.md](references/agreements.md)
- `_system/style-profile.md` from [references/style-profile.md](references/style-profile.md)

Write them in the language of this conversation. Keep the structure: every numbered rule, the
frontmatter key `accepted_notes: 0`, the section headings (translated) and their empty bodies.
Folder names, field names (`id`, `type`, `status`) and frontmatter keys stay English. Ask no
questionnaire.

### 5. Download and rebuild

If `models.missing` was not empty, run `qmd.mjs download`. It can outlast the host's command time
limit, so run it in the background. The user does not see its output: until it ends, never wait more
than 30 seconds at a time, and after every wait tell the user the latest progress line, even if it
has barely changed. If it fails or is cut off, running setup again continues it.

If `index` was `unreadable` or `wrong_model`, then run `qmd.mjs rebuild`. Unless the vault holds
fewer than 20 notes, run it in the background too and report its progress in the same way.

### 6. Prove

Run `qmd.mjs trial` with a time limit of at least 10 minutes. It adds a temporary sample to `notes/`,
checks that the chosen model embedded it and that search finds it, and removes it.

It also indexes whatever notes are not indexed yet. When `index` was `absent` or the vault holds 20
notes or more, run it in the background like the download, without the time limit, and report its
progress in the same way.

### 7. Report

Say the vault is **ready** only if `trial` printed `"state": "ready"`. Otherwise say it is **not
ready**, give the reason in plain language (for `trial.model_not_proven`, that the rule "search uses
the chosen model" is not met), and say that running setup again continues from here.

If the agreements file existed before this run, compare it with the numbered rules in
[references/agreements.md](references/agreements.md), whatever language it is in. Name each rule that
is missing or cut off. Leave the file as it is: this does not stop the vault from being ready.
