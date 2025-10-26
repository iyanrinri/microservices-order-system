export interface Order {
  id: string;
  userId: number;
  itemId: string;
  itemName: string;
  quantity: number;
  status: OrderStatus;
  createdAt: Date;
}

export enum OrderStatus {
  PENDING = 'pending',
  CANCELLED = 'cancelled',
  FULFILLED = 'fulfilled',
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  description: string;
  unit: string;
}

export interface InventoryItem {
  itemId: string;
  itemName: string;
  userId: number;
  available_quantity: number;
  reserved_quantity: number;
}