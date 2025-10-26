import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';
import { Product, Inventory, User, Order } from '../database/entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product, Inventory, User, Order]),
  ],
  controllers: [OrderController],
  providers: [OrderService],
  exports: [OrderService],
})
export class OrderModule {}