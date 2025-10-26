export const EVENTS = {
  ORDER_CREATED: 'order.created',
  INVENTORY_UPDATED: 'inventory.updated',
  INVENTORY_FAILED: 'inventory.failed',
} as const;

export interface OrderCreatedEvent {
  orderId: string;
  itemId: string;
  itemName: string;
  quantity: number;
  username: string;
  timestamp: Date;
}

export interface InventoryUpdatedEvent {
  orderId: string;
  itemId: string;
  itemName: string;
  quantityReserved: number;
  remainingStock: number;
  username: string;
  timestamp: Date;
}

export interface InventoryFailedEvent {
  orderId: string;
  itemId: string;
  itemName: string;
  requestedQuantity: number;
  availableStock: number;
  username: string;
  reason: string;
  timestamp: Date;
}