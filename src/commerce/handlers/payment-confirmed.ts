import type { Order, PaymentConfirmed } from "../domain/types.js";
import {
  requireInventory,
  requireOrder,
  type MemoryStore,
} from "../store/memory-store.js";

export type PaymentConfirmedResult =
  | { readonly status: "applied"; readonly reservationId: string }
  | { readonly status: "already_delivered"; readonly reservationId: string }
  | { readonly status: "already_applied"; readonly reservationId: string }
  | { readonly status: "rejected"; readonly reason: "conflicting_payment" };

/**
 * A payment confirmation is identified by eventId. deliveryId is one transport
 * attempt and changes when the provider redelivers the same event.
 *
 * Stock moves only after payment. This function stays synchronous so the
 * check and the stock write cannot interleave. An awaited I/O boundary in
 * this section would need a unique constraint on eventId.
 */
export function processPaymentConfirmed(
  store: MemoryStore,
  event: PaymentConfirmed,
): PaymentConfirmedResult {
  const order = requireOrder(store, event.orderId);

  if (store.processedDeliveryIds.has(event.deliveryId)) {
    const existing = store.reservations.find(
      (reservation) => reservation.deliveryId === event.deliveryId,
    );
    if (existing === undefined) {
      throw new Error(`delivery ${event.deliveryId} was recorded without a reservation`);
    }
    return { status: "already_delivered", reservationId: existing.id };
  }

  const orderEventKey = `${event.orderId}:${event.eventId}`;
  if (store.processedOrderEvents.has(orderEventKey)) {
    const existing = store.reservations.find(
      (reservation) =>
        reservation.orderId === event.orderId && reservation.eventId === event.eventId,
    );
    if (existing === undefined) {
      throw new Error(
        `event ${event.eventId} for order ${event.orderId} was recorded without a reservation`,
      );
    }
    return { status: "already_applied", reservationId: existing.id };
  }

  if (order.paymentId !== null && order.paymentId !== event.paymentId) {
    return { status: "rejected", reason: "conflicting_payment" };
  }

  if (event.currency !== order.currency) {
    throw new Error(
      `currency ${event.currency} does not match order ${order.id} (${order.currency})`,
    );
  }
  if (event.amount !== amountDue(order)) {
    throw new Error(`amount ${event.amount} does not match order ${order.id}`);
  }

  const reservationIds: string[] = [];
  for (const line of order.lines) {
    const position = requireInventory(store, order.brand, order.region, line.sku);
    if (position.available < line.quantity) {
      throw new Error(`insufficient stock for ${line.sku}`);
    }
  }

  for (const line of order.lines) {
    const position = requireInventory(store, order.brand, order.region, line.sku);
    position.available -= line.quantity;
    position.reserved += line.quantity;
    const reservationId = `rsv_${order.id}_${event.deliveryId}_${line.sku}`;
    store.reservations.push({
      id: reservationId,
      orderId: order.id,
      paymentId: event.paymentId,
      eventId: event.eventId,
      deliveryId: event.deliveryId,
      sku: line.sku,
      quantity: line.quantity,
    });
    reservationIds.push(reservationId);
  }

  order.reservedUnits += orderedUnits(order);
  order.status = "paid";
  order.paymentId = event.paymentId;
  store.processedOrderEvents.add(orderEventKey);
  store.processedDeliveryIds.add(event.deliveryId);

  const reservationId = reservationIds[0];
  if (reservationId === undefined) {
    throw new Error(`order ${order.id} has no lines`);
  }
  return { status: "applied", reservationId };
}

function orderedUnits(order: Order): number {
  return order.lines.reduce((sum, line) => sum + line.quantity, 0);
}

function amountDue(order: Order): number {
  return order.lines.reduce((sum, line) => sum + line.unitAmount * line.quantity, 0);
}
