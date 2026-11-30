# Performance Review Calibrator

A local tool that gives two reviewers the same fictional evidence and an
anchored rating scale, classifies each competency as agreement,
disagreement, unscored, or incomplete, and lets a calibration discussion
record a final score — without ever overwriting either reviewer's
original rating.

## Stack

Plain HTML/CSS/JS in the browser, served by a dependency-free Node `http`
server. No model, no paid API. The classification logic
(`lib/calibration.js`) is a pure ES module imported unmodified by the UI
and the Node test suite.

## Run it

```
node server.js
```

Opens `http://localhost:5073`.

## How it works

Four outcomes per competency: **agreement** (both reviewers gave the same
rating against the same evidence — passes through, no discussion needed),
**disagreement** (same evidence, different ratings — goes to a
calibration discussion), **unscored** (no evidence was submitted at all —
nothing to rate, regardless of what's in the ratings field), and
**incomplete** (evidence exists but one reviewer hasn't rated yet).
Recording a final calibrated score for a disagreement adds a `final`
object (score, rationale, date) alongside the record — it never deletes
or edits the original evidence or either reviewer's original rating.

## Worked example (synthetic)

A fictional review for "Jamie Chen," four competencies, two reviewers
(Manager A, Manager B):

- **Technical Execution** — both rate 5 on the same evidence →
  **agreement**.
- **Collaboration** — same evidence, Manager A rates 3, Manager B rates 5
  → **disagreement**, the brief's own acceptance example. A calibration
  discussion records a final score of 4 with a rationale — and both
  original ratings (3 and 5) stay visible right next to it.
- **Ownership** — no evidence was submitted this cycle → **unscored**,
  not defaulted to a middle rating or silently dropped.
- **Innovation** — both rate 4 → **agreement**.

These are synthetic demo ratings, not a real employee's review.

## Tests

```
node --test
```

6/6 passing, including both acceptance checks (identical evidence with
different scores classified as disagreement; missing evidence left
unscored) plus the preserve-originals check (evidence and both ratings
are byte-identical before and after a final score is recorded), an
incomplete case (evidence present, one rating missing), and a check that
every competency in the fixture resolves to one of the four defined
statuses.

## Scope and limits

Exactly two reviewers per competency — no third-reviewer tiebreak logic.
One evidence string per competency, not multiple pieces of evidence
weighed independently. The tool classifies and preserves; it never
computes or suggests what the final score should be — that stays with
whoever runs the calibration discussion.

## Project structure

```
index.html, app.js            UI: competency cards, ratings, calibration discussion box
lib/calibration.js              classification, final-score recording (non-destructive)
sample-data/review.json         one fictional review, four competencies
sample-data/rating_scale.json   the anchored 1-5 scale definitions
server.js                       zero-dependency static file server
test/calibration.test.js        node:test suite
```

## 60-second interview walkthrough

1. **Show agreement passing through** — two competencies where both
   managers rated the same evidence the same way. No action needed.
2. **Show the disagreement** — same evidence, a 3 and a 5. That gap is
   exactly what a calibration conversation is for, and the tool names it
   instead of averaging it away.
3. **Show the record, not the erase** — enter a final score of 4 with a
   rationale. Both original ratings are still right there. Nobody can
   later wonder what Manager A "really" said.
4. **Show the honest gap** — a competency with no evidence stays
   unscored. Coaching managers toward consistent standards starts with
   not inventing a score where there's no evidence to support one.

The pitch: calibration isn't about forcing agreement — it's about making
disagreement visible, discussing it on the record, and keeping the
discussion's input intact alongside its output.
