import { Test, TestingModule } from '@nestjs/testing';
import { NotificationController } from './notification.controller';
import { InventoryUpdatedEvent, InventoryFailedEvent } from '../shared/events/events';

describe('NotificationController', () => {
  let controller: NotificationController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotificationController],
    }).compile();

    controller = module.get<NotificationController>(NotificationController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('handleInventoryUpdated', () => {
    const mockInventoryUpdatedEvent: InventoryUpdatedEvent = {
      orderId: 'order-123',
      itemId: 'TEST-SKU-001',
      itemName: 'Test Product',
      quantityReserved: 3,
      remainingStock: 7,
      username: 'testuser',
      timestamp: new Date(),
    };

    it('should handle inventory updated event successfully', async () => {
      // Mock logger to capture log calls
      const logSpy = jest.spyOn(controller['logger'], 'log');

      await controller.handleInventoryUpdated(mockInventoryUpdatedEvent);

      expect(logSpy).toHaveBeenCalledWith('Order successfully processed for user testuser');
      expect(logSpy).toHaveBeenCalledWith('Order ID: order-123');
      expect(logSpy).toHaveBeenCalledWith('Product: Test Product (TEST-SKU-001)');
      expect(logSpy).toHaveBeenCalledWith('Quantity Reserved: 3');
      expect(logSpy).toHaveBeenCalledWith('Remaining Stock: 7');
    });

    it('should not throw errors during event handling', async () => {
      await expect(controller.handleInventoryUpdated(mockInventoryUpdatedEvent)).resolves.toBeUndefined();
    });
  });

  describe('handleInventoryFailed', () => {
    const mockInventoryFailedEvent: InventoryFailedEvent = {
      orderId: 'order-456',
      itemId: 'TEST-SKU-002',
      itemName: 'Another Product',
      requestedQuantity: 5,
      availableStock: 2,
      username: 'testuser2',
      reason: 'Insufficient stock',
      timestamp: new Date(),
    };

    it('should handle inventory failed event successfully', async () => {
      // Mock logger to capture log calls
      const logSpy = jest.spyOn(controller['logger'], 'log');

      await controller.handleInventoryFailed(mockInventoryFailedEvent);

      expect(logSpy).toHaveBeenCalledWith('Order failed for user testuser2');
      expect(logSpy).toHaveBeenCalledWith('Order ID: order-456');
      expect(logSpy).toHaveBeenCalledWith('Product: TEST-SKU-002 (Another Product)');
      expect(logSpy).toHaveBeenCalledWith('Requested: 5, Available: 2');
      expect(logSpy).toHaveBeenCalledWith('Reason: Insufficient stock');
    });

    it('should not throw errors during event handling', async () => {
      await expect(controller.handleInventoryFailed(mockInventoryFailedEvent)).resolves.toBeUndefined();
    });
  });
});