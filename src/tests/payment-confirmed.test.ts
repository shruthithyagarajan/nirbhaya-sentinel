import { describe, expect, it } from "vitest";
import { catalog, seedStore } from "../commerce/catalog/seed.js";
import type { Brand, Currency, Order, Region } from "../commerce/domain/types.js";
import { processPaymentConfirmed } from "../commerce/handlers/payment-confirmed.js";
import { placeOrder } from "../commerce/orders/place-order.js";
import { inventoryKey, type MemoryStore } from "../commerce/store/memory-store.js";

const brandsUnderTest = [
  { brand: "studio", region: "US", currency: "USD", sku: "studio-kurta" },
  { brand: "adorn", region: "IN", currency: "INR", sku: "adorn-ring" },
  { brand: "atelier", region: "AE", currency: "AED", sku: "atelier-tote" },
] as const satisfies readonly {
  brand: Brand;
  region: Region;
  currency: Currency;
  sku: string;
}[];

function amountDue(order: Order): number {
  return order.lines.reduce((sum, line) => sum + line.unitAmount * line.quantity, 0);
}

function placeSample(
  store: MemoryStore,
  sample: (typeof brandsUnderTest)[number],
  orderId: string,
): Order {
  return placeOrder(store, {
    id: orderId,
    brand: sample.brand,
    region: sample.region,
    currency: sample.currency,
    lines: [{ sku: sample.sku, quantity: 1 }],
  });
}

describe("payment.confirmed", () => {
  it("applies a payment confirmation once", () => {
    const store = seedStore();
    const sample = brandsUnderTest[2];
    const order = placeSample(store, sample, "ord_atelier");
    const position = store.inventory.get(
      inventoryKey(sample.brand, sample.region, sample.sku),
    );
    if (position === undefined) {
      throw new Error(`missing seed stock for ${sample.sku}`);
    }
    const onHand = position.onHand;

    const result = processPaymentConfirmed(store, {
      eventId: "evt_1",
      paymentId: "pay_1",
      deliveryId: "del_1",
      orderId: order.id,
      amount: amountDue(order),
      currency: order.currency,
    });

    expect(result).toEqual({ status: "applied", reservationId: "rsv_ord_atelier_del_1_atelier-tote" });
    expect(order.status).toBe("paid");
    expect(order.paymentId).toBe("pay_1");
    expect(order.reservedUnits).toBe(1);
    expect(store.reservations).toHaveLength(1);
    expect(store.reservations[0]).toMatchObject({
      orderId: "ord_atelier",
      eventId: "evt_1",
      paymentId: "pay_1",
      deliveryId: "del_1",
      quantity: 1,
    });
    expect(position.available).toBe(onHand - 1);
    expect(position.reserved).toBe(1);
    expect(position.onHand).toBe(onHand);
    expect(position.available + position.reserved).toBe(position.onHand);
  });

  it("ignores a replay of the same deliveryId", () => {
    const store = seedStore();
    const sample = brandsUnderTest[0];
    const order = placeSample(store, sample, "ord_studio");
    const event = {
      eventId: "evt_1",
      paymentId: "pay_1",
      deliveryId: "del_1",
      orderId: order.id,
      amount: amountDue(order),
      currency: order.currency,
    };

    const first = processPaymentConfirmed(store, event);
    const availableAfterFirst = store.inventory.get(
      inventoryKey(sample.brand, sample.region, sample.sku),
    )?.available;
    const second = processPaymentConfirmed(store, event);

    expect(first).toEqual({
      status: "applied",
      reservationId: "rsv_ord_studio_del_1_studio-kurta",
    });
    expect(second).toEqual({
      status: "already_delivered",
      reservationId: "rsv_ord_studio_del_1_studio-kurta",
    });
    expect(store.reservations).toHaveLength(1);
    expect(order.reservedUnits).toBe(1);
    expect(order.status).toBe("paid");
    expect(
      store.inventory.get(inventoryKey(sample.brand, sample.region, sample.sku))?.available,
    ).toBe(availableAfterFirst);
  });

  it("reserves inventory once when the same eventId is redelivered", () => {
    const store = seedStore();
    const sample = brandsUnderTest[2];
    const order = placeSample(store, sample, "ord_atelier");
    const item = catalog.find((entry) => entry.sku === sample.sku);
    if (item === undefined) {
      throw new Error(`missing catalog item ${sample.sku}`);
    }

    processPaymentConfirmed(store, {
      eventId: "evt_1",
      paymentId: "pay_1",
      deliveryId: "del_1",
      orderId: order.id,
      amount: amountDue(order),
      currency: order.currency,
    });
    processPaymentConfirmed(store, {
      eventId: "evt_1",
      paymentId: "pay_1",
      deliveryId: "del_2",
      orderId: order.id,
      amount: amountDue(order),
      currency: order.currency,
    });

    const position = store.inventory.get(
      inventoryKey(sample.brand, sample.region, sample.sku),
    );
    expect({
      reservations: store.reservations.filter((reservation) => reservation.orderId === order.id)
        .length,
      reservedUnits: order.reservedUnits,
      available: position?.available,
      reserved: position?.reserved,
    }).toEqual({
      reservations: 1,
      reservedUnits: 1,
      available: item.onHand - 1,
      reserved: 1,
    });
  });

  it("reserves inventory once for Studio, Adorn, and Atelier when the same event is redelivered", () => {
    const observed = brandsUnderTest.map((sample) => {
      const store = seedStore();
      const order = placeSample(store, sample, `ord_${sample.brand}`);
      const eventBase = {
        eventId: "evt_1",
        paymentId: "pay_1",
        orderId: order.id,
        amount: amountDue(order),
        currency: order.currency,
      };
      processPaymentConfirmed(store, { ...eventBase, deliveryId: "del_1" });
      processPaymentConfirmed(store, { ...eventBase, deliveryId: "del_2" });
      const position = store.inventory.get(
        inventoryKey(sample.brand, sample.region, sample.sku),
      );
      return {
        brand: sample.brand,
        reservations: store.reservations.length,
        reservedUnits: order.reservedUnits,
        available: position?.available,
      };
    });

    expect(observed).toEqual(
      brandsUnderTest.map((sample) => ({
        brand: sample.brand,
        reservations: 1,
        reservedUnits: 1,
        available: 9,
      })),
    );
  });

  it("rejects a second paymentId for an order that is already paid", () => {
    const store = seedStore();
    const sample = brandsUnderTest[1];
    const order = placeSample(store, sample, "ord_adorn");
    const position = store.inventory.get(
      inventoryKey(sample.brand, sample.region, sample.sku),
    );
    if (position === undefined) {
      throw new Error(`missing seed stock for ${sample.sku}`);
    }

    const first = processPaymentConfirmed(store, {
      eventId: "evt_1",
      paymentId: "pay_1",
      deliveryId: "del_1",
      orderId: order.id,
      amount: amountDue(order),
      currency: order.currency,
    });
    const availableAfterPayment = position.available;
    const second = processPaymentConfirmed(store, {
      eventId: "evt_2",
      paymentId: "pay_2",
      deliveryId: "del_2",
      orderId: order.id,
      amount: amountDue(order),
      currency: order.currency,
    });

    expect(first.status).toBe("applied");
    expect(second).toEqual({ status: "rejected", reason: "conflicting_payment" });
    expect(order.paymentId).toBe("pay_1");
    expect(order.reservedUnits).toBe(1);
    expect(store.reservations).toHaveLength(1);
    expect(position.available).toBe(availableAfterPayment);
    expect(store.processedDeliveryIds.has("del_2")).toBe(false);
  });
});
