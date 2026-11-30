// Classifies each competency by comparing two independent reviewer
// ratings against the same evidence, and records a final calibrated
// score without ever overwriting the original two ratings - a
// calibration discussion adds information, it doesn't erase it.

export function classify(competency) {
  const hasEvidence = Boolean(competency.evidence && competency.evidence.trim() !== '');
  const [reviewerA, reviewerB] = Object.keys(competency.ratings);
  const ratingA = competency.ratings[reviewerA];
  const ratingB = competency.ratings[reviewerB];

  if (!hasEvidence) {
    return { id: competency.id, status: 'unscored', reason: 'No evidence was submitted for this competency - nothing to score.' };
  }
  if (ratingA == null || ratingB == null) {
    return { id: competency.id, status: 'incomplete', reason: 'Evidence exists but at least one reviewer has not submitted a rating yet.' };
  }
  if (ratingA === ratingB) {
    return { id: competency.id, status: 'agreement', ratingA, ratingB };
  }
  return { id: competency.id, status: 'disagreement', ratingA, ratingB, reviewerA, reviewerB };
}

export function calibrateReview(review) {
  return review.competencies.map((c) => ({ ...c, classification: classify(c) }));
}

// Adds a calibrated final score + rationale to a competency record
// without modifying its original evidence or either reviewer's rating.
export function recordFinalScore(competencyRecord, finalScore, rationale, recordedAt) {
  const { classification, ...original } = competencyRecord;
  return {
    ...original,
    classification,
    final: { score: finalScore, rationale, recordedAt },
  };
}
