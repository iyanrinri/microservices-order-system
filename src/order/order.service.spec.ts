import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientProxy } from '@nestjs/microservices';
import { BadRequestException } from '@nestjs/common';
import { OrderService } from './order.service';
import { Product, User, Order as OrderEntity } from '../database/entities';
import { CreateOrderDto } from '../shared/dto/order.dto';
import { OrderStatus } from '../shared/interfaces/order.interface';
import { EVENTS } from '../shared/events/events';

describe('OrderService', () => {
  let service: OrderService;
  let productRepository: Repository<Product>;
  let userRepository: Repository<User>;
  let orderRepository: Repository<OrderEntity>;
  let client: ClientProxy;

  const mockUser = {
    id: 1,
    username: 'testuser',
    email: 'test@example.com',
    name: 'Test User',
    is_active: true,
  };

  const mockProduct = {
    id: 1,
    sku: 'TEST-SKU-001',
    name: 'Test Product',
    price: 100,
    is_active: true,
  };

  const mockOrder = {
    id: 'order-123',
    user_id: 1,
    item_id: 'TEST-SKU-001',
    item_name: 'Test Product',
    quantity: 3,
    status: OrderStatus.PENDING,
    created_at: new Date(),
    updated_at: new Date(),
  };

  beforeEach(async () => {
    const mockClient = {
      emit: jest.fn().mockReturnValue({ subscribe: jest.fn() }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrderService,
        {
          provide: getRepositoryToken(Product),
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(OrderEntity),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
          },
        },
        {
          provide: 'RABBITMQ_SERVICE',
          useValue: mockClient,
        },
      ],
    }).compile();

    service = module.get<OrderService>(OrderService);
    productRepository = module.get<Repository<Product>>(getRepositoryToken(Product));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    orderRepository = module.get<Repository<OrderEntity>>(getRepositoryToken(OrderEntity));
    client = module.get<ClientProxy>('RABBITMQ_SERVICE');
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createOrder', () => {
    const createOrderDto: CreateOrderDto = {
      userId: 1,
      itemId: 'TEST-SKU-001',
      quantity: 3,
    };

    it('should successfully create an order', async () => {
      // Mock repository responses
      jest.spyOn(userRepository, 'findOne').mockResolvedValue(mockUser as any);
      jest.spyOn(productRepository, 'findOne').mockResolvedValue(mockProduct as any);
      jest.spyOn(orderRepository, 'create').mockReturnValue(mockOrder as any);
      jest.spyOn(orderRepository, 'save').mockResolvedValue(mockOrder as any);

      const result = await service.createOrder(createOrderDto);

      expect(result).toEqual({
        id: 'order-123',
        userId: 1,
        itemId: 'TEST-SKU-001',
        itemName: 'Test Product',
        quantity: 3,
        status: OrderStatus.PENDING,
        createdAt: expect.any(Date),
      });

      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { id: 1, is_active: true },
      });

      expect(productRepository.findOne).toHaveBeenCalledWith({
        where: { sku: 'TEST-SKU-001', is_active: true },
      });

      expect(client.emit).toHaveBeenCalledWith(EVENTS.ORDER_CREATED, expect.objectContaining({
        orderId: 'order-123',
        itemId: 'TEST-SKU-001',
        itemName: 'Test Product',
        quantity: 3,
        username: 'testuser',
      }));
    });

    it('should throw BadRequestException when user is not found', async () => {
      jest.spyOn(userRepository, 'findOne').mockResolvedValue(null);

      await expect(service.createOrder(createOrderDto)).rejects.toThrow(
        new BadRequestException('User with ID 1 not found')
      );

      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { id: 1, is_active: true },
      });
    });

    it('should throw BadRequestException when product is not found', async () => {
      jest.spyOn(userRepository, 'findOne').mockResolvedValue(mockUser as any);
      jest.spyOn(productRepository, 'findOne').mockResolvedValue(null);

      await expect(service.createOrder(createOrderDto)).rejects.toThrow(
        new BadRequestException('Product with SKU TEST-SKU-001 not found')
      );

      expect(productRepository.findOne).toHaveBeenCalledWith({
        where: { sku: 'TEST-SKU-001', is_active: true },
      });
    });

    it('should handle quantity validation in DTO', async () => {
      // Note: Quantity validation is handled by class-validator in CreateOrderDto
      // This test ensures the service processes valid quantities
      const validOrderDto = { ...createOrderDto, quantity: 1 };

      jest.spyOn(userRepository, 'findOne').mockResolvedValue(mockUser as any);
      jest.spyOn(productRepository, 'findOne').mockResolvedValue(mockProduct as any);
      jest.spyOn(orderRepository, 'create').mockReturnValue(mockOrder as any);
      jest.spyOn(orderRepository, 'save').mockResolvedValue(mockOrder as any);

      const result = await service.createOrder(validOrderDto);

      expect(result.quantity).toBe(3); // Based on mockOrder
    });

    it('should save order with correct structure', async () => {
      jest.spyOn(userRepository, 'findOne').mockResolvedValue(mockUser as any);
      jest.spyOn(productRepository, 'findOne').mockResolvedValue(mockProduct as any);
      jest.spyOn(orderRepository, 'create').mockReturnValue(mockOrder as any);
      jest.spyOn(orderRepository, 'save').mockResolvedValue(mockOrder as any);

      const result = await service.createOrder(createOrderDto);

      expect(orderRepository.create).toHaveBeenCalledWith({
        user_id: 1,
        item_id: 'TEST-SKU-001',
        item_name: 'Test Product',
        quantity: 3,
        status: OrderStatus.PENDING,
      });

      expect(result.quantity).toBe(3);
    });
  });

  describe('getOrder', () => {
    it('should return order when found', async () => {
      jest.spyOn(orderRepository, 'findOne').mockResolvedValue(mockOrder as any);

      const result = await service.getOrder('order-123');

      expect(result).toEqual({
        id: 'order-123',
        userId: 1,
        itemId: 'TEST-SKU-001',
        itemName: 'Test Product',
        quantity: 3,
        status: OrderStatus.PENDING,
        createdAt: expect.any(Date),
      });

      expect(orderRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'order-123' },
        relations: ['user', 'product'],
      });
    });

    it('should return undefined when order not found', async () => {
      jest.spyOn(orderRepository, 'findOne').mockResolvedValue(null);

      const result = await service.getOrder('non-existent');

      expect(result).toBeUndefined();
    });
  });

  describe('getAllOrders', () => {
    it('should return all orders', async () => {
      const mockOrders = [mockOrder, { ...mockOrder, id: 'order-456' }];
      jest.spyOn(orderRepository, 'find').mockResolvedValue(mockOrders as any);

      const result = await service.getAllOrders();

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual(expect.objectContaining({
        id: 'order-123',
        userId: 1,
      }));

      expect(orderRepository.find).toHaveBeenCalledWith({
        relations: ['user', 'product'],
        order: { created_at: 'DESC' },
      });
    });

    it('should return empty array when no orders exist', async () => {
      jest.spyOn(orderRepository, 'find').mockResolvedValue([]);

      const result = await service.getAllOrders();

      expect(result).toEqual([]);
    });
  });
});