import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { ClientProxy } from '@nestjs/microservices';
import { Inject } from '@nestjs/common';
import { Product, Inventory, Order } from '../database/entities';
import { InventoryUpdatedEvent, InventoryFailedEvent, EVENTS } from '../shared/events/events';
import { OrderStatus } from '../shared/interfaces/order.interface';

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(
    @InjectRepository(Product)
    private productRepository: Repository<Product>,
    
    @InjectRepository(Inventory)
    private inventoryRepository: Repository<Inventory>,

    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
    
    @Inject('RABBITMQ_SERVICE') private client: ClientProxy,
    private dataSource: DataSource,
  ) {}

  async findProductBySku(sku: string): Promise<Product | null> {
    return await this.productRepository.findOne({ 
      where: { sku, is_active: true },
      relations: ['inventories']
    });
  }

  async getInventoryByProductId(productId: string|number): Promise<Inventory | null> {
    const where = typeof productId === 'number' 
    ? { product_id: productId } 
    : { product_sku: productId };

    return this.inventoryRepository.findOne({
      where,
      relations: ['product'],
    });
  }

  async checkAndReduceStock(orderId: string, productSku: string, quantity: number, username: string): Promise<boolean> {
    // use db transaction dengan row lock untuk mencegah race condition
    return await this.dataSource.transaction(async (manager) => {
      const product = await manager.findOne(Product, { 
        where: { sku: productSku, is_active: true },
        relations: ['inventories']
      });
      
      if (!product) {
        this.logger.warn(`Product not found with SKU: ${productSku}`);
        const event: InventoryFailedEvent = {
          orderId,
          itemId: productSku,
          itemName: 'Unknown Product',
          requestedQuantity: quantity,
          availableStock: 0,
          username,
          reason: 'Product not found',
          timestamp: new Date(),
        };
        await manager.update(Order, { id: orderId }, { status: OrderStatus.CANCELLED });
        this.client.emit(EVENTS.INVENTORY_FAILED, event);
        return false;
      }

      let inventory = await manager
        .createQueryBuilder(Inventory, 'inventory')
        .where('inventory.product_id = :productId', { productId: product.id })
        .setLock('pessimistic_write') // lock row nya
        .getOne();

      if (!inventory) {
        inventory = manager.create(Inventory, {
          product_id: product.id,
          product_sku: product.sku,
          available_quantity: 0,
          reserved_quantity: 0,
          product: product
        });
        await manager.save(inventory);
        
        inventory = await manager
          .createQueryBuilder(Inventory, 'inventory')
          .where('inventory.product_id = :productId', { productId: product.id })
          .setLock('pessimistic_write')
          .getOne();
      }

      if (!inventory || inventory.available_quantity < quantity) {
        this.logger.warn(`Insufficient stock for ${product.sku}. Requested: ${quantity}, Available: ${inventory?.available_quantity || 0}`);
        
        const event: InventoryFailedEvent = {
          orderId,
          itemId: product.sku,
          itemName: product.name,
          requestedQuantity: quantity,
          availableStock: inventory?.available_quantity || 0,
          username,
          reason: 'Insufficient stock',
          timestamp: new Date(),
        };
        this.client.emit(EVENTS.INVENTORY_FAILED, event);
        await manager.update(Order, { id: orderId }, { status: OrderStatus.CANCELLED });
        return false;
      }

      const updateResult = await manager
        .createQueryBuilder()
        .update(Inventory)
        .set({
          available_quantity: () => `available_quantity - ${quantity}`,
          reserved_quantity: () => `reserved_quantity + ${quantity}`
        })
        .where('id = :id', { id: inventory.id })
        .andWhere('available_quantity >= :quantity', { quantity })
        .execute();

      if (updateResult.affected === 0) {
        const event: InventoryFailedEvent = {
          orderId,
          itemId: product.sku,
          itemName: product.name,
          requestedQuantity: quantity,
          availableStock: inventory.available_quantity,
          username,
          reason: 'Race condition - insufficient stock',
          timestamp: new Date(),
        };
        await manager.update(Order, { id: orderId }, { status: OrderStatus.CANCELLED });
        this.client.emit(EVENTS.INVENTORY_FAILED, event);
        return false;
      }

      const updatedInventory = await manager.findOne(Inventory, { 
        where: { id: inventory.id },
        relations: ['product']
      });

      if (!updatedInventory) {
        this.logger.error(`Failed to get updated inventory for product ${product.id}`);
        await manager.update(Order, { id: orderId }, { status: OrderStatus.CANCELLED });
        return false;
      }

      this.logger.log(`Stock reduced for order ${orderId}: ${quantity} units of ${product.name} (${product.id}). Remaining: ${updatedInventory.available_quantity}`);

      const event: InventoryUpdatedEvent = {
        orderId,
        itemId: product.sku,
        itemName: product.name,
        quantityReserved: quantity,
        remainingStock: updatedInventory.available_quantity,
        username,
        timestamp: new Date(),
      };

      await manager.update(Order, { id: orderId }, { status: OrderStatus.FULFILLED });
      
      // Emit setelah transaction di commit
      setImmediate(() => {
        this.client.emit(EVENTS.INVENTORY_UPDATED, event);
      });

      return true;
    });
  }
}