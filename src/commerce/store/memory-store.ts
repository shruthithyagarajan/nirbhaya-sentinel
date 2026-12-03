import type { Brand, InventoryPosition, Order, Region, Reservation } from "../domain/types.js";

export interface MemoryStore {
  readonly orders: Map<string, Order>;
  readonly inventory: Map<string, InventoryPosition>;
  readonly reservations: Reservation[];
  /** Transport attempts already applied. Keyed by deliveryId. */
  readonly processedDeliveryIds: Set<string>;
  /** Business events already applied per order. Keys are `${orderId}:${eventId}`. */
  readonly processedOrderEvents: Set<string>;
}

export function createMemoryStore(): MemoryStore {
  return {
    orders: new Map(),
    inventory: new Map(),
    reservations: [],
    processedDeliveryIds: new Set(),
    processedOrderEvents: new Set(),
  };
}

export function inventoryKey(brand: Brand, region: Region, sku: string): string {
  return `${brand}:${region}:${sku}`;
}

export function requireOrder(store: MemoryStore, orderId: string): Order {
  const order = store.orders.get(orderId);
  if (order === undefined) {
    throw new Error(`unknown order: ${orderId}`);
  }
  return order;
}

export function requireInventory(
  store: MemoryStore,
  brand: Brand,
  region: Region,
  sku: string,
): InventoryPosition {
  const position = store.inventory.get(inventoryKey(brand, region, sku));
  if (position === undefined) {
    throw new Error(`unknown sku: ${sku} for ${brand} ${region}`);
  }
  return position;
}
