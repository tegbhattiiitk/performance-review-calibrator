import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { classify, calibrateReview, recordFinalScore } from '../lib/calibration.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

function loadReview() {
  return JSON.parse(readFileSync(path.join(root, 'sample-data', 'review.json'), 'utf8'));
}
function find(records, id) {
  return records.find((c) => c.id === id);
}

test('acceptance check: identical evidence with different scores is classified as a disagreement', () => {
  const review = loadReview();
  const records = calibrateReview(review);
  const collab = find(records, 'collaboration');
  assert.equal(collab.classification.status, 'disagreement');
  assert.equal(collab.classification.ratingA, 3);
  assert.equal(collab.classification.ratingB, 5);
});

test('acceptance check: a competency with no evidence remains unscored, not defaulted', () => {
  const review = loadReview();
  const records = calibrateReview(review);
  const ownership = find(records, 'ownership');
  assert.equal(ownership.classification.status, 'unscored');
});

test('two reviewers who agree on the same evidence are classified as agreement, not flagged', () => {
  const review = loadReview();
  const records = calibrateReview(review);
  const tech = find(records, 'technical-execution');
  assert.equal(tech.classification.status, 'agreement');
  assert.equal(tech.classification.ratingA, 5);
});

test('acceptance check: recording a final score preserves both original ratings and the original evidence', () => {
  const review = loadReview();
  const records = calibrateReview(review);
  const collab = find(records, 'collaboration');
  const finalized = recordFinalScore(collab, 4, 'Manager B weighted design feedback only; Manager A factored in a support escalation.', '2026-02-01');

  // Originals untouched.
  assert.equal(finalized.evidence, collab.evidence);
  assert.equal(finalized.ratings['Manager A'], 3);
  assert.equal(finalized.ratings['Manager B'], 5);
  assert.equal(finalized.classification.status, 'disagreement');
  // Final score recorded alongside, not instead of.
  assert.equal(finalized.final.score, 4);
  assert.match(finalized.final.rationale, /support escalation/);
});

test('a competency with evidence but a missing rating is incomplete, not silently scored', () => {
  const record = { id: 'x', name: 'X', evidence: 'Some evidence.', ratings: { 'Manager A': 3, 'Manager B': null } };
  const result = classify(record);
  assert.equal(result.status, 'incomplete');
});

test('every competency in the fixture resolves to a defined classification status', () => {
  const review = loadReview();
  const records = calibrateReview(review);
  for (const r of records) {
    assert.ok(['agreement', 'disagreement', 'unscored', 'incomplete'].includes(r.classification.status));
  }
});
