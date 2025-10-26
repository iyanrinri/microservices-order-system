import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { InventoryService } from './inventory.service';
import { OrderCreatedEvent, EVENTS } from '../shared/events/events';

@Controller()
export class InventoryController {
  private readonly logger = new Logger(InventoryController.name);

  constructor(private readonly inventoryService: InventoryService) {}

  @EventPattern(EVENTS.ORDER_CREATED)
  async handleOrderCreated(@Payload() data: OrderCreatedEvent) {
    this.logger.log(`Inventory Service: Received order.created for order ${data.orderId}`);
    
    const success = await this.inventoryService.checkAndReduceStock(
      data.orderId,
      data.itemId,
      data.quantity,
      data.username
    );

    if (success) {
      this.logger.log(`Stock reduced for product ${data.itemId}, quantity: ${data.quantity}`);
    } else {
      this.logger.log(`Insufficient stock or product not found: ${data.itemId}`);
    }
  }
}