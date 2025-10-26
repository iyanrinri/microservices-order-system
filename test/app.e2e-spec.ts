import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { ClientProxy } from '@nestjs/microservices';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { Product, Inventory, Order, User } from '../src/database/entities';
import { InventoryService } from '../src/inventory/inventory.service';
import { OrderService } from '../src/order/order.service';
import { OrderStatus } from '../src/shared/interfaces/order.interface';

describe('Microservices Order System (e2e)', () => {
  let app: INestApplication<App>;
  let inventoryService: InventoryService;
  let orderService: OrderService;
  let productRepository: Repository<Product>;
  let inventoryRepository: Repository<Inventory>;
  let orderRepository: Repository<Order>;
  let userRepository: Repository<User>;
  let dataSource: DataSource;

  // Mock data
  const mockProduct = {
    id: 1,
    sku: 'TEST-SKU-E2E',
    name: 'E2E Test Product',
    price: 100,
    is_active: true,
  };

  const mockUser = {
    id: 1,
    username: 'e2euser',
    email: 'e2e@test.com',
    name: 'E2E Test User',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
    .overrideProvider(getRepositoryToken(Product))
    .useValue({
      findOne: jest.fn(),
      save: jest.fn(),
      create: jest.fn(),
    })
    .overrideProvider(getRepositoryToken(Inventory))
    .useValue({
      findOne: jest.fn(),
      save: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    })
    .overrideProvider(getRepositoryToken(Order))
    .useValue({
      findOne: jest.fn(),
      save: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    })
    .overrideProvider(getRepositoryToken(User))
    .useValue({
      findOne: jest.fn(),
      save: jest.fn(),
      create: jest.fn(),
    })
    .overrideProvider(DataSource)
    .useValue({
      transaction: jest.fn(),
      createQueryRunner: jest.fn(),
    })
    .overrideProvider('RABBITMQ_SERVICE')
    .useValue({
      emit: jest.fn().mockReturnValue({ subscribe: jest.fn() }),
      send: jest.fn().mockReturnValue({ subscribe: jest.fn() }),
    })
    .compile();

    app = moduleFixture.createNestApplication();
    
    // Get services and repositories
    inventoryService = moduleFixture.get<InventoryService>(InventoryService);
    orderService = moduleFixture.get<OrderService>(OrderService);
    productRepository = moduleFixture.get<Repository<Product>>(getRepositoryToken(Product));
    inventoryRepository = moduleFixture.get<Repository<Inventory>>(getRepositoryToken(Inventory));
    orderRepository = moduleFixture.get<Repository<Order>>(getRepositoryToken(Order));
    userRepository = moduleFixture.get<Repository<User>>(getRepositoryToken(User));
    dataSource = moduleFixture.get<DataSource>(DataSource);

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Order Creation Flow', () => {
    it('should successfully process an order with sufficient inventory', async () => {
      // Mock product exists with sufficient inventory
      const mockInventory = {
        id: 1,
        product_id: 1,
        product_sku: 'TEST-SKU-E2E',
        available_quantity: 10,
        reserved_quantity: 0,
        product: mockProduct,
      };

      // Mock transaction for inventory check
      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        setLock: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(mockInventory),
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({ affected: 1 }),
      };

      const mockTransactionManager = {
        findOne: jest.fn()
          .mockResolvedValueOnce(mockProduct) // Product lookup
          .mockResolvedValueOnce({ ...mockInventory, available_quantity: 7 }), // Updated inventory
        createQueryBuilder: jest.fn()
          .mockReturnValueOnce(mockQueryBuilder) // Inventory lock
          .mockReturnValueOnce(mockQueryBuilder), // Update query
        update: jest.fn().mockResolvedValue({ affected: 1 }),
      };

      (dataSource.transaction as jest.Mock).mockImplementation((callback) => 
        callback(mockTransactionManager)
      );

      // Test the inventory reduction
      const result = await inventoryService.checkAndReduceStock(
        'e2e-order-123',
        'TEST-SKU-E2E',
        3,
        'e2euser'
      );

      expect(result).toBe(true);
      expect(mockTransactionManager.findOne).toHaveBeenCalledWith(
        Product,
        expect.objectContaining({
          where: { sku: 'TEST-SKU-E2E', is_active: true },
        })
      );
    });

    it('should fail when product does not exist', async () => {
      const mockTransactionManager = {
        findOne: jest.fn().mockResolvedValue(null), // Product not found
        update: jest.fn().mockResolvedValue({ affected: 1 }),
      };

      (dataSource.transaction as jest.Mock).mockImplementation((callback) => 
        callback(mockTransactionManager)
      );

      const result = await inventoryService.checkAndReduceStock(
        'e2e-order-456',
        'NON-EXISTENT-SKU',
        3,
        'e2euser'
      );

      expect(result).toBe(false);
      expect(mockTransactionManager.findOne).toHaveBeenCalledWith(
        Product,
        expect.objectContaining({
          where: { sku: 'NON-EXISTENT-SKU', is_active: true },
        })
      );
    });

    it('should fail when insufficient inventory', async () => {
      const mockInventory = {
        id: 1,
        product_id: 1,
        product_sku: 'TEST-SKU-E2E',
        available_quantity: 2, // Only 2 available
        reserved_quantity: 0,
        product: mockProduct,
      };

      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        setLock: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(mockInventory),
      };

      const mockTransactionManager = {
        findOne: jest.fn().mockResolvedValue(mockProduct),
        createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
        update: jest.fn().mockResolvedValue({ affected: 1 }),
      };

      (dataSource.transaction as jest.Mock).mockImplementation((callback) => 
        callback(mockTransactionManager)
      );

      const result = await inventoryService.checkAndReduceStock(
        'e2e-order-789',
        'TEST-SKU-E2E',
        5, // Requesting 5, but only 2 available
        'e2euser'
      );

      expect(result).toBe(false);
    });
  });

  describe('Race Condition Protection', () => {
    it('should handle concurrent inventory updates correctly', async () => {
      const mockInventory = {
        id: 1,
        product_id: 1,
        product_sku: 'TEST-SKU-E2E',
        available_quantity: 5,
        reserved_quantity: 0,
        product: mockProduct,
      };

      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        setLock: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(mockInventory),
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({ affected: 0 }), // Simulated race condition
      };

      const mockTransactionManager = {
        findOne: jest.fn().mockResolvedValue(mockProduct),
        createQueryBuilder: jest.fn()
          .mockReturnValueOnce(mockQueryBuilder) // Inventory lock
          .mockReturnValueOnce(mockQueryBuilder), // Update query
        update: jest.fn().mockResolvedValue({ affected: 1 }),
      };

      (dataSource.transaction as jest.Mock).mockImplementation((callback) => 
        callback(mockTransactionManager)
      );

      const result = await inventoryService.checkAndReduceStock(
        'e2e-order-race',
        'TEST-SKU-E2E',
        3,
        'e2euser'
      );

      // Should fail due to race condition (affected = 0)
      expect(result).toBe(false);
    });
  });

  describe('Product Lookup', () => {
    it('should find product by SKU', async () => {
      jest.spyOn(productRepository, 'findOne').mockResolvedValue(mockProduct as any);

      const result = await inventoryService.findProductBySku('TEST-SKU-E2E');

      expect(result).toEqual(mockProduct);
      expect(productRepository.findOne).toHaveBeenCalledWith({
        where: { sku: 'TEST-SKU-E2E', is_active: true },
        relations: ['inventories'],
      });
    });

    it('should return null for non-existent product', async () => {
      jest.spyOn(productRepository, 'findOne').mockResolvedValue(null);

      const result = await inventoryService.findProductBySku('NON-EXISTENT');

      expect(result).toBeNull();
    });
  });
});
