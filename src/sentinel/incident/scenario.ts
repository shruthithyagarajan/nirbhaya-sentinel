import { catalog, seedStore } from "../../commerce/catalog/seed.js";
import type { Brand, Order, PaymentConfirmed } from "../../commerce/domain/types.js";
import { processPaymentConfirmed } from "../../commerce/handlers/payment-confirmed.js";
import { placeOrder } from "../../commerce/orders/place-order.js";
import {
  inventoryKey,
  type MemoryStore,
} from "../../commerce/store/memory-store.js";

export interface RedeliveryRun {
  readonly orderId: string;
  readonly brand: Brand;
  readonly sku: string;
  readonly eventId: string;
  readonly paymentId: string;
  readonly deliveryIds: readonly [string, string];
  readonly orderedUnits: number;
  readonly onHand: number;
  readonly availableBefore: number;
  readonly reservedBefore: number;
  readonly availableAfter: number;
  readonly reservedAfter: number;
  readonly reservedUnits: number;
  readonly reservationCount: number;
  readonly reservationIds: readonly string[];
}

export interface RedeliveryReproduction {
  readonly store: MemoryStore;
  readonly runs: readonly RedeliveryRun[];
}

/**
 * Places one single-unit order per seeded brand and delivers the same
 * payment event twice, with a new deliveryId on the second attempt.
 */
export function reproducePaymentRedelivery(): RedeliveryReproduction {
  const store = seedStore();
  const runs: RedeliveryRun[] = [];

  for (const item of catalog) {
    const orderId = `ord_${item.brand}`;
    const eventId = `evt_${item.brand}`;
    const paymentId = `pay_${item.brand}`;
    const deliveryIds = [`del_${item.brand}_1`, `del_${item.brand}_2`] as const;
    const order = placeOrder(store, {
      id: orderId,
      brand: item.brand,
      region: item.region,
      currency: item.currency,
      lines: [{ sku: item.sku, quantity: 1 }],
    });
    const before = readPosition(store, order);
    const firstDelivery = deliveryIds[0];
    const secondDelivery = deliveryIds[1];

    processPaymentConfirmed(store, eventFor(order, eventId, paymentId, firstDelivery));
    processPaymentConfirmed(store, eventFor(order, eventId, paymentId, secondDelivery));

    const after = readPosition(store, order);
    const reservations = store.reservations.filter(
      (reservation) => reservation.orderId === order.id && reservation.eventId === eventId,
    );
    runs.push({
      orderId: order.id,
      brand: order.brand,
      sku: item.sku,
      eventId,
      paymentId,
      deliveryIds: [firstDelivery, secondDelivery],
      orderedUnits: orderedUnits(order),
      onHand: before.onHand,
      availableBefore: before.available,
      reservedBefore: before.reserved,
      availableAfter: after.available,
      reservedAfter: after.reserved,
      reservedUnits: order.reservedUnits,
      reservationCount: reservations.length,
      reservationIds: reservations.map((reservation) => reservation.id),
    });
  }

  return { store, runs };
}

function eventFor(
  order: Order,
  eventId: string,
  paymentId: string,
  deliveryId: string,
): PaymentConfirmed {
  return {
    eventId,
    paymentId,
    deliveryId,
    orderId: order.id,
    amount: order.lines.reduce((sum, line) => sum + line.unitAmount * line.quantity, 0),
    currency: order.currency,
  };
}

function orderedUnits(order: Order): number {
  return order.lines.reduce((sum, line) => sum + line.quantity, 0);
}

function readPosition(store: MemoryStore, order: Order): {
  onHand: number;
  available: number;
  reserved: number;
} {
  const line = order.lines[0];
  if (line === undefined) {
    throw new Error(`order ${order.id} has no lines`);
  }
  const position = store.inventory.get(inventoryKey(order.brand, order.region, line.sku));
  if (position === undefined) {
    throw new Error(`missing stock for ${line.sku}`);
  }
  return {
    onHand: position.onHand,
    available: position.available,
    reserved: position.reserved,
  };
}
