import { Test, TestingModule } from '@nestjs/testing';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';

describe('InventoryController', () => {
  let controller: InventoryController;
  let inventoryService: InventoryService;

  const mockInventoryService = {
    checkAndReduceStock: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [InventoryController],
      providers: [
        {
          provide: InventoryService,
          useValue: mockInventoryService,
        },
      ],
    }).compile();

    controller = module.get<InventoryController>(InventoryController);
    inventoryService = module.get<InventoryService>(InventoryService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('handleOrderCreated', () => {
    const mockOrderCreatedEvent = {
      orderId: 'order-123',
      itemId: 'TEST-SKU-001',
      itemName: 'Test Product',
      quantity: 3,
      username: 'testuser',
      timestamp: new Date(),
    };

    it('should call inventoryService.checkAndReduceStock with correct parameters', async () => {
      mockInventoryService.checkAndReduceStock.mockResolvedValue(true);

      await controller.handleOrderCreated(mockOrderCreatedEvent);

      expect(inventoryService.checkAndReduceStock).toHaveBeenCalledWith(
        'order-123',
        'TEST-SKU-001',
        3,
        'testuser'
      );
      expect(inventoryService.checkAndReduceStock).toHaveBeenCalledTimes(1);
    });

    it('should handle successful stock reduction', async () => {
      mockInventoryService.checkAndReduceStock.mockResolvedValue(true);

      // Should not throw any errors
      await expect(controller.handleOrderCreated(mockOrderCreatedEvent)).resolves.toBeUndefined();
    });

    it('should handle failed stock reduction', async () => {
      mockInventoryService.checkAndReduceStock.mockResolvedValue(false);

      // Should not throw any errors even when stock reduction fails
      await expect(controller.handleOrderCreated(mockOrderCreatedEvent)).resolves.toBeUndefined();
    });

    it('should handle service errors gracefully', async () => {
      const error = new Error('Database connection failed');
      mockInventoryService.checkAndReduceStock.mockRejectedValue(error);

      // Should propagate the error (this is expected behavior for event handlers)
      await expect(controller.handleOrderCreated(mockOrderCreatedEvent)).rejects.toThrow(error);
    });
  });
});