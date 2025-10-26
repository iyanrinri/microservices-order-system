import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Repository, QueryRunner } from 'typeorm';
import { ClientProxy } from '@nestjs/microservices';
import { InventoryService } from './inventory.service';
import { Product, Inventory, Order } from '../database/entities';
import { EVENTS } from '../shared/events/events';
import { OrderStatus } from '../shared/interfaces/order.interface';

describe('InventoryService', () => {
  let service: InventoryService;
  let productRepository: Repository<Product>;
  let inventoryRepository: Repository<Inventory>;
  let orderRepository: Repository<Order>;
  let dataSource: DataSource;
  let client: ClientProxy;
  let queryRunner: QueryRunner;

  const mockProduct = {
    id: 1,
    sku: 'TEST-SKU-001',
    name: 'Test Product',
    price: 100,
    is_active: true,
    inventories: [],
  };

  const mockInventory = {
    id: 1,
    product_id: 1,
    product_sku: 'TEST-SKU-001',
    available_quantity: 10,
    reserved_quantity: 0,
    product: mockProduct,
  };

  const mockOrder = {
    id: 'order-123',
    status: OrderStatus.PENDING,
  };

  beforeEach(async () => {
    // Mock QueryRunner
    queryRunner = {
      manager: {
        findOne: jest.fn(),
        create: jest.fn(),
        save: jest.fn(),
        update: jest.fn(),
        createQueryBuilder: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        setLock: jest.fn().mockReturnThis(),
        getOne: jest.fn(),
        set: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        execute: jest.fn(),
      },
      connect: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
    } as any;

    const mockDataSource = {
      transaction: jest.fn().mockImplementation((callback) => callback(queryRunner.manager)),
      createQueryRunner: jest.fn().mockReturnValue(queryRunner),
    };

    const mockClient = {
      emit: jest.fn().mockReturnValue({ subscribe: jest.fn() }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InventoryService,
        {
          provide: getRepositoryToken(Product),
          useValue: {
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Inventory),
          useValue: {
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            update: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Order),
          useValue: {
            update: jest.fn(),
          },
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
        {
          provide: 'RABBITMQ_SERVICE',
          useValue: mockClient,
        },
      ],
    }).compile();

    service = module.get<InventoryService>(InventoryService);
    productRepository = module.get<Repository<Product>>(getRepositoryToken(Product));
    inventoryRepository = module.get<Repository<Inventory>>(getRepositoryToken(Inventory));
    orderRepository = module.get<Repository<Order>>(getRepositoryToken(Order));
    dataSource = module.get<DataSource>(DataSource);
    client = module.get<ClientProxy>('RABBITMQ_SERVICE');
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findProductBySku', () => {
    it('should return a product when found', async () => {
      jest.spyOn(productRepository, 'findOne').mockResolvedValue(mockProduct as any);

      const result = await service.findProductBySku('TEST-SKU-001');

      expect(result).toEqual(mockProduct);
      expect(productRepository.findOne).toHaveBeenCalledWith({
        where: { sku: 'TEST-SKU-001', is_active: true },
        relations: ['inventories'],
      });
    });

    it('should return null when product not found', async () => {
      jest.spyOn(productRepository, 'findOne').mockResolvedValue(null);

      const result = await service.findProductBySku('NON-EXISTENT');

      expect(result).toBeNull();
    });
  });

  describe('getInventoryByProductId', () => {
    it('should return inventory when found by product ID (number)', async () => {
      jest.spyOn(inventoryRepository, 'findOne').mockResolvedValue(mockInventory as any);

      const result = await service.getInventoryByProductId(1);

      expect(result).toEqual(mockInventory);
      expect(inventoryRepository.findOne).toHaveBeenCalledWith({
        where: { product_id: 1 },
        relations: ['product'],
      });
    });

    it('should return inventory when found by product SKU (string)', async () => {
      jest.spyOn(inventoryRepository, 'findOne').mockResolvedValue(mockInventory as any);

      const result = await service.getInventoryByProductId('TEST-SKU-001');

      expect(result).toEqual(mockInventory);
      expect(inventoryRepository.findOne).toHaveBeenCalledWith({
        where: { product_sku: 'TEST-SKU-001' },
        relations: ['product'],
      });
    });
  });

  describe('checkAndReduceStock', () => {
    beforeEach(() => {
      // Reset mocks
      jest.clearAllMocks();
    });

    it('should successfully reduce stock when product exists and has sufficient quantity', async () => {
      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        setLock: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(mockInventory),
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({ affected: 1 }),
      };

      queryRunner.manager.findOne = jest.fn()
        .mockResolvedValueOnce(mockProduct) // First call for product
        .mockResolvedValueOnce({ ...mockInventory, available_quantity: 7 }); // Second call for updated inventory

      queryRunner.manager.createQueryBuilder = jest.fn()
        .mockReturnValueOnce(mockQueryBuilder) // For inventory lock
        .mockReturnValueOnce(mockQueryBuilder); // For update

      queryRunner.manager.update = jest.fn().mockResolvedValue({ affected: 1 });

      const result = await service.checkAndReduceStock('order-123', 'TEST-SKU-001', 3, 'testuser');

      expect(result).toBe(true);
      
      // Wait for setImmediate to execute
      await new Promise(resolve => setImmediate(resolve));
      
      expect(client.emit).toHaveBeenCalledWith(EVENTS.INVENTORY_UPDATED, expect.objectContaining({
        orderId: 'order-123',
        itemId: 'TEST-SKU-001',
        quantityReserved: 3,
        remainingStock: 7,
        username: 'testuser',
      }));
    });

    it('should fail when product is not found', async () => {
      queryRunner.manager.findOne = jest.fn().mockResolvedValue(null);

      const result = await service.checkAndReduceStock('order-123', 'NON-EXISTENT', 3, 'testuser');

      expect(result).toBe(false);
      expect(client.emit).toHaveBeenCalledWith(EVENTS.INVENTORY_FAILED, expect.objectContaining({
        orderId: 'order-123',
        itemId: 'NON-EXISTENT',
        reason: 'Product not found',
        username: 'testuser',
      }));
    });

    it('should fail when insufficient stock', async () => {
      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        setLock: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ ...mockInventory, available_quantity: 2 }),
      };

      queryRunner.manager.findOne = jest.fn().mockResolvedValue(mockProduct);
      queryRunner.manager.createQueryBuilder = jest.fn().mockReturnValue(mockQueryBuilder);

      const result = await service.checkAndReduceStock('order-123', 'TEST-SKU-001', 5, 'testuser');

      expect(result).toBe(false);
      expect(client.emit).toHaveBeenCalledWith(EVENTS.INVENTORY_FAILED, expect.objectContaining({
        orderId: 'order-123',
        reason: 'Insufficient stock',
        requestedQuantity: 5,
        availableStock: 2,
      }));
    });

    it('should handle race condition when update affects 0 rows', async () => {
      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        setLock: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(mockInventory),
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({ affected: 0 }), // Simulate race condition
      };

      queryRunner.manager.findOne = jest.fn().mockResolvedValue(mockProduct);
      queryRunner.manager.createQueryBuilder = jest.fn()
        .mockReturnValueOnce(mockQueryBuilder) // For inventory lock
        .mockReturnValueOnce(mockQueryBuilder); // For update

      const result = await service.checkAndReduceStock('order-123', 'TEST-SKU-001', 3, 'testuser');

      expect(result).toBe(false);
      expect(client.emit).toHaveBeenCalledWith(EVENTS.INVENTORY_FAILED, expect.objectContaining({
        reason: 'Race condition - insufficient stock',
      }));
    });

    it('should create new inventory when product exists but has no inventory record', async () => {
      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        setLock: jest.fn().mockReturnThis(),
        getOne: jest.fn()
          .mockResolvedValueOnce(null) // First call returns null (no inventory)
          .mockResolvedValueOnce({ ...mockInventory, available_quantity: 0 }), // Second call after creation
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({ affected: 0 }), // Should fail due to 0 stock
      };

      queryRunner.manager.findOne = jest.fn().mockResolvedValue(mockProduct);
      queryRunner.manager.create = jest.fn().mockReturnValue(mockInventory);
      queryRunner.manager.save = jest.fn().mockResolvedValue(mockInventory);
      queryRunner.manager.createQueryBuilder = jest.fn()
        .mockReturnValueOnce(mockQueryBuilder) // For initial inventory check
        .mockReturnValueOnce(mockQueryBuilder) // For inventory lock after creation
        .mockReturnValueOnce(mockQueryBuilder); // For update

      const result = await service.checkAndReduceStock('order-123', 'TEST-SKU-001', 3, 'testuser');

      expect(result).toBe(false);
      expect(queryRunner.manager.create).toHaveBeenCalled();
      expect(queryRunner.manager.save).toHaveBeenCalled();
    });
  });
});