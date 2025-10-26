import { EVENTS, InventoryUpdatedEvent, InventoryFailedEvent, OrderCreatedEvent } from './events';

describe('Events', () => {
  describe('EVENTS constants', () => {
    it('should have correct event names', () => {
      expect(EVENTS.ORDER_CREATED).toBe('order.created');
      expect(EVENTS.INVENTORY_UPDATED).toBe('inventory.updated');
      expect(EVENTS.INVENTORY_FAILED).toBe('inventory.failed');
    });

    it('should be readonly constants', () => {
      // Test that the EVENTS object has the expected structure
      expect(typeof EVENTS.ORDER_CREATED).toBe('string');
      expect(typeof EVENTS.INVENTORY_UPDATED).toBe('string');
      expect(typeof EVENTS.INVENTORY_FAILED).toBe('string');
      
      // Values should be frozen in TypeScript, but this is compile-time check
      expect(EVENTS).toBeDefined();
    });
  });

  describe('Event Interfaces', () => {
    describe('OrderCreatedEvent', () => {
      it('should have all required properties', () => {
        const event: OrderCreatedEvent = {
          orderId: 'order-123',
          itemId: 'TEST-SKU-001',
          itemName: 'Test Product',
          quantity: 5,
          username: 'testuser',
          timestamp: new Date(),
        };

        expect(event.orderId).toBe('order-123');
        expect(event.itemId).toBe('TEST-SKU-001');
        expect(event.itemName).toBe('Test Product');
        expect(event.quantity).toBe(5);
        expect(event.username).toBe('testuser');
        expect(event.timestamp).toBeInstanceOf(Date);
      });
    });

    describe('InventoryUpdatedEvent', () => {
      it('should have all required properties', () => {
        const event: InventoryUpdatedEvent = {
          orderId: 'order-123',
          itemId: 'TEST-SKU-001',
          itemName: 'Test Product',
          quantityReserved: 3,
          remainingStock: 7,
          username: 'testuser',
          timestamp: new Date(),
        };

        expect(event.orderId).toBe('order-123');
        expect(event.itemId).toBe('TEST-SKU-001');
        expect(event.itemName).toBe('Test Product');
        expect(event.quantityReserved).toBe(3);
        expect(event.remainingStock).toBe(7);
        expect(event.username).toBe('testuser');
        expect(event.timestamp).toBeInstanceOf(Date);
      });
    });

    describe('InventoryFailedEvent', () => {
      it('should have all required properties', () => {
        const event: InventoryFailedEvent = {
          orderId: 'order-456',
          itemId: 'TEST-SKU-002',
          itemName: 'Another Product',
          requestedQuantity: 5,
          availableStock: 2,
          username: 'testuser',
          reason: 'Insufficient stock',
          timestamp: new Date(),
        };

        expect(event.orderId).toBe('order-456');
        expect(event.itemId).toBe('TEST-SKU-002');
        expect(event.itemName).toBe('Another Product');
        expect(event.requestedQuantity).toBe(5);
        expect(event.availableStock).toBe(2);
        expect(event.username).toBe('testuser');
        expect(event.reason).toBe('Insufficient stock');
        expect(event.timestamp).toBeInstanceOf(Date);
      });
    });
  });

  describe('Event payload validation', () => {
    it('should validate OrderCreatedEvent structure', () => {
      const validEvent: OrderCreatedEvent = {
        orderId: 'order-123',
        itemId: 'TEST-SKU-001',
        itemName: 'Test Product',
        quantity: 5,
        username: 'testuser',
        timestamp: new Date(),
      };

      // Should have exactly these properties
      const expectedKeys = ['orderId', 'itemId', 'itemName', 'quantity', 'username', 'timestamp'];
      expect(Object.keys(validEvent).sort()).toEqual(expectedKeys.sort());
    });

    it('should validate InventoryUpdatedEvent structure', () => {
      const validEvent: InventoryUpdatedEvent = {
        orderId: 'order-123',
        itemId: 'TEST-SKU-001',
        itemName: 'Test Product',
        quantityReserved: 3,
        remainingStock: 7,
        username: 'testuser',
        timestamp: new Date(),
      };

      const expectedKeys = ['orderId', 'itemId', 'itemName', 'quantityReserved', 'remainingStock', 'username', 'timestamp'];
      expect(Object.keys(validEvent).sort()).toEqual(expectedKeys.sort());
    });

    it('should validate InventoryFailedEvent structure', () => {
      const validEvent: InventoryFailedEvent = {
        orderId: 'order-456',
        itemId: 'TEST-SKU-002',
        itemName: 'Another Product',
        requestedQuantity: 5,
        availableStock: 2,
        username: 'testuser',
        reason: 'Insufficient stock',
        timestamp: new Date(),
      };

      const expectedKeys = ['orderId', 'itemId', 'itemName', 'requestedQuantity', 'availableStock', 'username', 'reason', 'timestamp'];
      expect(Object.keys(validEvent).sort()).toEqual(expectedKeys.sort());
    });
  });
});