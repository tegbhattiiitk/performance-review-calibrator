import { calibrateReview, recordFinalScore } from './lib/calibration.js';

const el = (id) => document.getElementById(id);

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

let state = { records: [] };

async function load() {
  const [review, scale] = await Promise.all([
    fetch('sample-data/review.json').then((r) => r.json()),
    fetch('sample-data/rating_scale.json').then((r) => r.json()),
  ]);
  el('reviewTitle').textContent = `${review.employee} — ${review.cycle}`;
  el('scaleText').textContent = Object.entries(scale).map(([n, label]) => `${n} = ${label}`).join(' · ');
  state.records = calibrateReview(review);
  render();
}

function render() {
  el('compList').innerHTML = state.records
    .map((c, i) => {
      const status = c.classification.status;
      const ratingsHtml = status === 'unscored'
        ? '<span class="scale">No ratings - nothing to compare.</span>'
        : `<div class="ratings">${Object.entries(c.ratings).map(([r, v]) => `<span>${escapeHtml(r)}: <b>${v ?? '—'}</b></span>`).join('')}</div>`;

      const finalBox = status === 'disagreement'
        ? `<div class="final-box">
            <b>Calibration discussion</b>
            <div style="margin-top:6px">Final score: <input type="number" min="1" max="5" class="finalScore" data-index="${i}" value="${c.final?.score ?? ''}" />
            <span class="saved-note">${c.final ? `recorded ${escapeHtml(c.final.recordedAt)}` : ''}</span></div>
            <input type="text" class="rationale" data-index="${i}" placeholder="Rationale for the calibrated score" value="${escapeHtml(c.final?.rationale ?? '')}" />
            <button class="saveFinalBtn" data-index="${i}">Save Calibrated Score</button>
          </div>`
        : '';

      return `<div class="comp-card ${status}">
        <div class="comp-head">
          <b>${escapeHtml(c.name)}</b>
          <span class="pill pill-${status}">${escapeHtml(status)}</span>
        </div>
        <div class="evidence">${escapeHtml(c.evidence) || 'No evidence submitted.'}</div>
        ${ratingsHtml}
        ${finalBox}
      </div>`;
    })
    .join('');

  el('compList').querySelectorAll('.saveFinalBtn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.index);
      const score = Number(document.querySelector(`.finalScore[data-index="${i}"]`).value);
      const rationale = document.querySelector(`.rationale[data-index="${i}"]`).value;
      state.records[i] = recordFinalScore(state.records[i], score, rationale, new Date().toISOString().slice(0, 10));
      render();
    });
  });
}

load().catch((err) => {
  el('compList').innerHTML = 'Failed to load: ' + escapeHtml(err.message);
});
