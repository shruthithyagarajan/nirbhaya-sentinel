import type { Brand, Currency, Region } from "../domain/types.js";
import { createMemoryStore, inventoryKey, type MemoryStore } from "../store/memory-store.js";

export interface CatalogItem {
  readonly sku: string;
  readonly name: string;
  readonly brand: Brand;
  readonly region: Region;
  readonly currency: Currency;
  /** Minor currency units. */
  readonly unitAmount: number;
  readonly onHand: number;
}

export const catalog: readonly CatalogItem[] = [
  {
    sku: "studio-kurta",
    name: "Linen kurta",
    brand: "studio",
    region: "US",
    currency: "USD",
    unitAmount: 12_000,
    onHand: 10,
  },
  {
    sku: "adorn-ring",
    name: "Gold ring",
    brand: "adorn",
    region: "IN",
    currency: "INR",
    unitAmount: 4_500_000,
    onHand: 10,
  },
  {
    sku: "atelier-tote",
    name: "Leather tote",
    brand: "atelier",
    region: "AE",
    currency: "AED",
    unitAmount: 89_000,
    onHand: 10,
  },
];

export function findCatalogItem(
  brand: Brand,
  region: Region,
  sku: string,
): CatalogItem | undefined {
  return catalog.find(
    (item) => item.brand === brand && item.region === region && item.sku === sku,
  );
}

export function seedStore(): MemoryStore {
  const store = createMemoryStore();
  for (const item of catalog) {
    store.inventory.set(inventoryKey(item.brand, item.region, item.sku), {
      sku: item.sku,
      brand: item.brand,
      region: item.region,
      onHand: item.onHand,
      available: item.onHand,
      reserved: 0,
    });
  }
  return store;
}
