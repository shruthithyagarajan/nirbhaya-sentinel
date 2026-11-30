import type { Brand, Currency, Order, Region } from "../domain/types.js";
import { findCatalogItem } from "../catalog/seed.js";
import type { MemoryStore } from "../store/memory-store.js";

export interface PlaceOrderLine {
  readonly sku: string;
  readonly quantity: number;
}

export interface PlaceOrderInput {
  readonly id: string;
  readonly brand: Brand;
  readonly region: Region;
  readonly currency: Currency;
  readonly lines: readonly PlaceOrderLine[];
}

/**
 * Records an order in awaiting_payment. Stock is not reserved until a
 * payment confirmation is applied.
 */
export function placeOrder(store: MemoryStore, input: PlaceOrderInput): Order {
  if (store.orders.has(input.id)) {
    throw new Error(`order already exists: ${input.id}`);
  }
  if (input.lines.length === 0) {
    throw new Error("order has no lines");
  }

  const lines = input.lines.map((line) => {
    if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
      throw new Error(`invalid quantity for ${line.sku}`);
    }
    const item = findCatalogItem(input.brand, input.region, line.sku);
    if (item === undefined) {
      throw new Error(`unknown sku: ${line.sku} for ${input.brand} ${input.region}`);
    }
    if (item.currency !== input.currency) {
      throw new Error(
        `currency ${input.currency} does not match ${item.sku} (${item.currency})`,
      );
    }
    return {
      sku: line.sku,
      quantity: line.quantity,
      unitAmount: item.unitAmount,
    };
  });

  const order: Order = {
    id: input.id,
    brand: input.brand,
    region: input.region,
    currency: input.currency,
    lines,
    status: "awaiting_payment",
    reservedUnits: 0,
    paymentId: null,
  };
  store.orders.set(order.id, order);
  return order;
}
