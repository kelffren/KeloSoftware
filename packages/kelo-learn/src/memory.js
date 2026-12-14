/** Pure knowledge-level memory helpers. No storage, network, XP or paid services. */
const DAY = 86400000;
/** Record a scored retrieval. Recognition and hinted answers do not establish mastery. */
export function recordKnowledge(previous, attempt, now = Date.now()) {
  if (!Number.isFinite(now) || typeof attempt.correct !== 'boolean') throw new TypeError('Invalid attempt');
  const old = previous || { interval: 0, streak: 0, attempts: 0 };
  const independent = attempt.correct && attempt.mode === 'recall' && !attempt.hinted;
  const streak = independent ? old.streak + 1 : 0;
  const interval = independent ? Math.min(60, Math.max(1, old.interval * 2)) : 0;
  return { interval, streak, attempts: old.attempts + 1, last: now,
    due: now + (interval ? interval * DAY : 600000), independent };
}
/** Rank reviewed knowledge by overdue time; estimates are not calibrated probabilities. */
export function rankKnowledge(memory, now = Date.now()) {
  return Object.entries(memory).filter(([,v]) => v.due <= now)
    .sort((a,b) => a[1].due - b[1].due || a[0].localeCompare(b[0])).map(([id]) => id);
}
/** Select a reviewed sentence containing overdue knowledge, with at most two unseen units. */
export function selectSentence(sentences, memory, now = Date.now()) {
  const due = new Set(rankKnowledge(memory, now));
  return sentences.map(sentence => {
    const ids = [...new Set(sentence.knowledge)];
    return {sentence, unseen: ids.filter(id => !Object.hasOwn(memory,id)).length,
      score: ids.filter(id => due.has(id)).length};
  }).filter(x => x.unseen <= 2).sort((a,b) => b.score-a.score || a.unseen-b.unseen)[0]?.sentence ?? null;
}
/** Create an opt-in audio script; the caller controls playback and pauses. */
export function ambientScript(sentences) {
  return sentences.flatMap(s => [{text:s.es,lang:'es'},{pauseMs:4000},{text:s.en,lang:'en-US'}]);
}
/** Count unique newly learned units verified independently after seven days per active minute. */
export function retainedPerMinute(records, minutes) {
  if (!Number.isFinite(minutes) || minutes <= 0) return null;
  return new Set(records.filter(r => r.newAtBaseline === true && r.correct === true &&
    r.mode === 'recall' && !r.hinted && r.testedAt-r.learnedAt >= 7*DAY).map(r=>r.id)).size/minutes;
}
