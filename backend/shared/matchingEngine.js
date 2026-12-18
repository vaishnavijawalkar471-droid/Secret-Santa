/**
 * Constraint-based Secret Santa matcher.
 * exclusions: [{ giverId, recipientId }]
 * history: [{ giverId, recipientId }] from previous events
 * Existing assignments can be pinned during dropout repair.
 */
export function generateMatching({ participantIds, exclusions = [], history = [], pinned = {} }) {
  const ids = [...new Set(participantIds)];
  if (ids.length < 2) throw new Error('At least two participants are required.');
  if (ids.length !== participantIds.length) throw new Error('Duplicate participant IDs are not allowed.');
  const excluded = new Set(exclusions.map(p => `${p.giverId}->${p.recipientId}`));
  const previous = new Set(history.map(p => `${p.giverId}->${p.recipientId}`));
  const assignment = { ...pinned };
  const pinnedRecipients = new Set();
  for (const [giver, recipient] of Object.entries(assignment)) {
    if (!ids.includes(giver) || !ids.includes(recipient) || giver === recipient || excluded.has(`${giver}->${recipient}`)) throw new Error('Pinned assignment violates a draw constraint.');
    if (pinnedRecipients.has(recipient)) throw new Error('Pinned assignments give the same recipient to more than one person.');
    pinnedRecipients.add(recipient);
  }
  const givers = ids.filter(id => !(id in assignment));
  const remaining = ids.filter(id => !pinnedRecipients.has(id));
  // Prefer candidates never previously received by this giver; allow a repeat only if needed.
  const candidatesFor = giver => remaining.filter(recipient => recipient !== giver && !excluded.has(`${giver}->${recipient}`));
  function search(pool, strictHistory) {
    if (givers.length === 0) return true;
    const unassigned = new Set(givers);
    const result = { ...assignment };
    function visit(left) {
      if (!left.length) return true;
      // Minimum remaining values: choose the giver with the fewest legal recipients.
      let chosen = null, choices = null;
      for (const giver of left) {
        const options = pool(giver).filter(r => !Object.values(result).includes(r));
        if (choices === null || options.length < choices.length) { chosen = giver; choices = options; }
      }
      if (!choices?.length) return false;
      for (const recipient of choices) {
        result[chosen] = recipient;
        if (visit(left.filter(x => x !== chosen))) return true;
        delete result[chosen];
      }
      return false;
    }
    if (visit([...unassigned])) return result;
    return null;
  }
  const strict = search(giver => candidatesFor(giver).filter(r => !previous.has(`${giver}->${r}`)), true);
  if (strict) return { assignments: strict, repeatedPairs: [], usedHistoricalFallback: false };
  const fallback = search(candidatesFor, false);
  if (!fallback) throw new Error('No valid draw exists with the current participants and restrictions. Adjust exclusions or participant list.');
  const repeatedPairs = Object.entries(fallback).filter(([giver, recipient]) => previous.has(`${giver}->${recipient}`)).map(([giverId, recipientId]) => ({ giverId, recipientId }));
  return { assignments: fallback, repeatedPairs, usedHistoricalFallback: true };
}

/** Remove a dropout and repair only assignments involving that person where possible. */
export function repairAfterDropout({ participantIds, assignments, dropoutId, exclusions = [], history = [] }) {
  const remainingIds = participantIds.filter(id => id !== dropoutId);
  if (!participantIds.includes(dropoutId)) throw new Error('Dropout is not a participant in this event.');
  const old = { ...assignments };
  // Pin every unaffected assignment. A giver whose recipient dropped, and the dropout, must be reassigned.
  const pinnedEntries = [];
  for (const [giver, recipient] of Object.entries(old)) {
    if (giver !== dropoutId && recipient !== dropoutId) pinnedEntries.push([giver, recipient]);
  }
  let result, preservedCount = pinnedEntries.length;
  while (preservedCount >= 0) {
    const pinned = Object.fromEntries(pinnedEntries.slice(0, preservedCount));
    try {
      result = generateMatching({ participantIds: remainingIds, exclusions, history, pinned });
      break;
    } catch (error) {
      if (!/No valid draw exists|Pinned assignment/.test(error.message)) throw error;
      preservedCount--;
    }
  }
  if (!result) throw new Error('No valid draw exists after removing the participant.');
  const changed = Object.entries(result.assignments).filter(([giver, recipient]) => old[giver] !== recipient).map(([giverId, recipientId]) => ({ giverId, from: old[giverId] ?? null, to: recipientId }));
  return { ...result, changed, preservedCount };
}
