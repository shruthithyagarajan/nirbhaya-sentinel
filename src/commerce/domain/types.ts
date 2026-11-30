export const brands = ["studio", "adorn", "atelier"] as const;
export type Brand = (typeof brands)[number];

export const regions = ["US", "UK", "IN", "AE"] as const;
export type Region = (typeof regions)[number];

export const currencies = ["USD", "GBP", "INR", "AED"] as const;
export type Currency = (typeof currencies)[number];

export type OrderStatus = "awaiting_payment" | "paid";

export interface OrderLine {
  readonly sku: string;
  readonly quantity: number;
  /** Minor currency units. Copied from the catalog when the order is placed. */
  readonly unitAmount: number;
}

export interface Order {
  readonly id: string;
  readonly brand: Brand;
  readonly region: Region;
  readonly currency: Currency;
  readonly lines: readonly OrderLine[];
  status: OrderStatus;
  /** Units reserved for this order. Stays 0 until payment is confirmed. */
  reservedUnits: number;
  paymentId: string | null;
}

export interface InventoryPosition {
  readonly sku: string;
  readonly brand: Brand;
  readonly region: Region;
  /** Seeded quantity. Available plus reserved stays equal to this value. */
  readonly onHand: number;
  available: number;
  reserved: number;
}

export interface Reservation {
  readonly id: string;
  readonly orderId: string;
  readonly paymentId: string;
  readonly eventId: string;
  readonly deliveryId: string;
  readonly sku: string;
  readonly quantity: number;
}

/**
 * A payment provider notification. eventId and paymentId identify the
 * business event. deliveryId identifies one transport attempt and changes
 * when the same event is redelivered.
 */
export interface PaymentConfirmed {
  readonly eventId: string;
  readonly paymentId: string;
  readonly deliveryId: string;
  readonly orderId: string;
  readonly amount: number;
  readonly currency: Currency;
}
