import type { Settlement } from './types';

// R24a: "all settled" requires at least one settlement — an unsettled group
// (no settlements yet) is not "fully settled".
export function areAllSettlementsCompleted(settlements: Settlement[]): boolean {
  return settlements.length > 0 && settlements.every(s => s.status === 'completed');
}
