import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import {
  InventoryUpdatedEvent,
  InventoryFailedEvent,
  EVENTS,
} from '../shared/events/events';

@Controller()
export class NotificationController {
  private readonly logger = new Logger(NotificationController.name);

  @EventPattern(EVENTS.INVENTORY_UPDATED)
  async handleInventoryUpdated(@Payload() data: InventoryUpdatedEvent) {
    const message = `Order successfully processed for user ${data.username}`;

    this.logger.log(message);
    this.logger.log(`Order ID: ${data.orderId}`);
    this.logger.log(`Product: ${data.itemName} (${data.itemId})`);
    this.logger.log(`Quantity Reserved: ${data.quantityReserved}`);
    this.logger.log(`Remaining Stock: ${data.remainingStock}`);
  }

  @EventPattern(EVENTS.INVENTORY_FAILED)
  async handleInventoryFailed(@Payload() data: InventoryFailedEvent) {
    const message = `Order failed for user ${data.username}`;

    this.logger.log(message);
    this.logger.log(`Order ID: ${data.orderId}`);
    this.logger.log(`Product: ${data.itemId} (${data.itemName})`);
    this.logger.log(
      `Requested: ${data.requestedQuantity}, Available: ${data.availableStock}`,
    );
    this.logger.log(`Reason: ${data.reason}`);
  }
}
