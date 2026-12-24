# Style calibration

## Eligibility

Direct mode needs all three:

1. At least **10 distinct accepted notes** grounded in the user's own explanations.
2. At least **3 accepted examples** of the requested explanatory form.
3. One trial note of the requested form explicitly accepted as understandable and representative of
   the style.

Ten is an operating threshold, not a guarantee. When 1 and 2 hold, propose a trial note through the
usual approved list. Write the trial note from a source without the user's explanation: it is the
only such note allowed before direct mode is open. Only its explicit acceptance opens direct mode,
for the forms it covers. If the user does not
accept it, propose to revise or remove it, and direct mode stays closed.

Count notes, not revisions or paragraphs: count the rows of the accepted examples table without the
trial note, and set `accepted_notes` to that number. Each needs an attributable user explanation and explicit
acceptance of the resulting wording: approving a candidate list does not accept future wording, so
ask for that feedback after writing, as the skill's After writing section says. One answer may accept several named notes. AI-generated notes
do not count unless the user later supplies their own explanation and accepts the result. Notes of
uncertain origin cannot count.

## Coverage and references

Name the explanatory form of each accepted example from this list: mechanism, comparison,
procedure, decision or claim. Write it in the vault's language and match it by meaning. A thought
that fits none of them gets no direct mode.

Assess observable preferences: order of explanation, depth, introduction of terms, examples,
analogies, causal reasoning and treatment of limits. The subject alone does not decide coverage.

For each direct task read **3-5 accepted references** that match the explanatory form and the user's
actual feedback, not the whole corpus. Without an adequate set, ask for a guided explanation for the
new form; forms already covered stay ready. Keep clarity preferences without copying mistakes.
Accuracy comes first. Infer nothing about personality or abilities from writing samples.

## The style profile

Evidence lives in `_system/style-profile.md`, which `vault-setup` created. Its headings are written
in the user's language, so match them by meaning.

| Where | What goes there |
| --- | --- |
| frontmatter `accepted_notes` | Number of qualifying notes listed under accepted examples. |
| How you explain | Confirmed preferences, each linked to an example note. |
| Words and tone | Preferred wording and tone, with examples. |
| Accepted examples | Table: note `id`, path, evidence of the user's explanation, acceptance, explanatory form. The trial note and supported forms are recorded here too. |
| Corrections you made | What the user changed and why. |

Keep it small: short evidence summaries with dates, no invented quotes, no whole chats, no copies of
notes. Change it only when actual feedback changes the evidence, and list that change in the
proposal.

Reconcile stale paths by `id`. Drop deleted or disqualified notes and lower the counter; below 10,
return to guided mode. A changed claim or explanation follows
[Changing an Accepted note](../SKILL.md#changing-an-accepted-note). A high counter never
replaces missing evidence. In a shared vault, ask whose profile applies.
