import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateOrderDto } from '../shared/dto/order.dto';
import { Order, OrderStatus } from '../shared/interfaces/order.interface';
import { OrderCreatedEvent, EVENTS } from '../shared/events/events';
import { ClientProxy } from '@nestjs/microservices';
import { Inject } from '@nestjs/common';
import { Product, User, Order as OrderEntity } from '../database/entities';

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(
    @InjectRepository(Product)
    private productRepository: Repository<Product>,

    @InjectRepository(User)
    private userRepository: Repository<User>,

    @InjectRepository(OrderEntity)
    private orderRepository: Repository<OrderEntity>,
    
    @Inject('RABBITMQ_SERVICE') private client: ClientProxy,
  ) {}

  async createOrder(createOrderDto: CreateOrderDto): Promise<Order> {
    const user = await this.userRepository.findOne({
      where: { id: createOrderDto.userId, is_active: true }
    });

    if (!user) {
      throw new BadRequestException(`User with ID ${createOrderDto.userId} not found`);
    }

    const product = await this.productRepository.findOne({
      where: { sku: createOrderDto.itemId, is_active: true }
    });

    if (!product) {
      throw new BadRequestException(`Product with SKU ${createOrderDto.itemId} not found`);
    }
    
    const orderEntity = this.orderRepository.create({
      user_id: createOrderDto.userId,
      item_id: createOrderDto.itemId,
      item_name: product.name,
      quantity: createOrderDto.quantity,
      status: OrderStatus.PENDING,
    });

    const savedOrder = await this.orderRepository.save(orderEntity);

    const order: Order = {
      id: savedOrder.id,
      userId: savedOrder.user_id,
      itemId: savedOrder.item_id,
      itemName: savedOrder.item_name,
      quantity: savedOrder.quantity,
      status: savedOrder.status,
      createdAt: savedOrder.created_at,
    };

    const event: OrderCreatedEvent = {
      orderId: order.id,
      itemId: order.itemId,
      itemName: order.itemName,
      quantity: order.quantity,
      username: user.username,
      timestamp: new Date(),
    };

    this.client.emit(EVENTS.ORDER_CREATED, event);

    this.logger.log(`Order created: ${savedOrder.id} for user ${user.username} - item ${product.name} (${product.sku})`);
    return order;
  }

  async getOrder(orderId: string): Promise<Order | undefined> {
    const orderEntity = await this.orderRepository.findOne({
      where: { id: orderId },
      relations: ['user', 'product']
    });

    if (!orderEntity) {
      return undefined;
    }

    return {
      id: orderEntity.id,
      userId: orderEntity.user_id,
      itemId: orderEntity.item_id,
      itemName: orderEntity.item_name,
      quantity: orderEntity.quantity,
      status: orderEntity.status,
      createdAt: orderEntity.created_at,
    };
  }

  async getAllOrders(): Promise<Order[]> {
    const orderEntities = await this.orderRepository.find({
      relations: ['user', 'product'],
      order: { created_at: 'DESC' }
    });

    return orderEntities.map(orderEntity => ({
      id: orderEntity.id,
      userId: orderEntity.user_id,
      itemId: orderEntity.item_id,
      itemName: orderEntity.item_name,
      quantity: orderEntity.quantity,
      status: orderEntity.status,
      createdAt: orderEntity.created_at,
    }));
  }

  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order | undefined> {
    const orderEntity = await this.orderRepository.findOne({
      where: { id: orderId }
    });

    if (orderEntity) {
      orderEntity.status = status;
      await this.orderRepository.save(orderEntity);
      this.logger.log(`Order ${orderId} status updated to ${status}`);
      
      return {
        id: orderEntity.id,
        userId: orderEntity.user_id,
        itemId: orderEntity.item_id,
        itemName: orderEntity.item_name,
        quantity: orderEntity.quantity,
        status: orderEntity.status,
        createdAt: orderEntity.created_at,
      };
    }
    return undefined;
  }
}