/**
 * Reservations are interval documents keyed by staff + interval start. Two
 * competing bookings for overlapping times therefore always target the same
 * document IDs, which is what makes Firestore transactions reject one of them.
 */
export function reservationId(staffId: string, intervalStartMs: number): string {
  return `res_${staffId}_${intervalStartMs}`;
}

export function requiredIntervals(
  startMs: number,
  endMs: number,
  stepMs: number,
): number[] {
  const intervals: number[] = [];
  for (let cursor = startMs; cursor < endMs; cursor += stepMs) {
    intervals.push(cursor);
  }
  return intervals;
}
