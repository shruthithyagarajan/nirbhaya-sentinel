import type { MemoryStore } from "../../commerce/store/memory-store.js";

export interface ReservationViolation {
  readonly orderId: string;
  readonly eventId: string;
  readonly reservationCount: number;
  readonly reservationIds: readonly string[];
}

/**
 * One payment event may create at most one inventory reservation for an order.
 * Reservations are grouped by orderId and eventId.
 */
export function detectDuplicateReservations(store: MemoryStore): ReservationViolation[] {
  const groups = new Map<string, { orderId: string; eventId: string; ids: string[] }>();

  for (const reservation of store.reservations) {
    const key = `${reservation.orderId}\0${reservation.eventId}`;
    const group = groups.get(key);
    if (group === undefined) {
      groups.set(key, {
        orderId: reservation.orderId,
        eventId: reservation.eventId,
        ids: [reservation.id],
      });
    } else {
      group.ids.push(reservation.id);
    }
  }

  const violations: ReservationViolation[] = [];
  for (const group of groups.values()) {
    if (group.ids.length > 1) {
      violations.push({
        orderId: group.orderId,
        eventId: group.eventId,
        reservationCount: group.ids.length,
        reservationIds: [...group.ids].sort(),
      });
    }
  }

  violations.sort((left, right) => {
    if (left.orderId !== right.orderId) {
      return left.orderId < right.orderId ? -1 : 1;
    }
    if (left.eventId !== right.eventId) {
      return left.eventId < right.eventId ? -1 : 1;
    }
    return 0;
  });
  return violations;
}
