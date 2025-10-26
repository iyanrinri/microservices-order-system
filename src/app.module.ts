import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { OrderModule } from './order/order.module';
import { InventoryModule } from './inventory/inventory.module';
import { NotificationModule } from './notification/notification.module';
import { DatabaseModule } from './database/database.module';
import { RabbitMQModule } from './rabbitmq/rabbitmq.module';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: '.env',
      isGlobal: true,
      expandVariables: true,
    }),
    RabbitMQModule,
    ThrottlerModule.forRoot([{
      name: 'short',
      ttl: 1000,
      limit: 3,
    }, {
      name: 'medium',
      ttl: 60000,
      limit: 20,
    }, {
      name: 'long',
      ttl: 900000,
      limit: 100,
    }]),
    DatabaseModule, 
    OrderModule, 
    InventoryModule, 
    NotificationModule
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
