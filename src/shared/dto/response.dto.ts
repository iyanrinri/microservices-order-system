import { ApiProperty } from '@nestjs/swagger';

export enum OrderStatus {
  PENDING = 'pending',
  CANCELLED = 'cancelled',
  FULFILLED = 'fulfilled',
}

export class OrderResponseDto {
  @ApiProperty({
    description: 'Unique order identifier',
    example: 'order-123',
  })
  id: string;

  @ApiProperty({
    description: 'User ID who placed the order',
    example: 1,
  })
  userId: number;

  @ApiProperty({
    description: 'Item/Product ID',
    example: 'product-123',
  })
  itemId: string;

  @ApiProperty({
    description: 'Item/Product name',
    example: 'Laptop Dell XPS 13',
  })
  itemName: string;

  @ApiProperty({
    description: 'Quantity ordered',
    example: 2,
  })
  quantity: number;

  @ApiProperty({
    description: 'Order status',
    enum: OrderStatus,
    example: OrderStatus.PENDING,
  })
  status: OrderStatus;

  @ApiProperty({
    description: 'Order creation timestamp',
    example: '2025-10-26T10:30:00.000Z',
  })
  createdAt: Date;
}

export class ErrorResponseDto {
  @ApiProperty({
    description: 'HTTP status code',
    example: 400,
  })
  statusCode: number;

  @ApiProperty({
    description: 'Error message',
    example: 'Validation failed',
  })
  message: string;

  @ApiProperty({
    description: 'Detailed error information',
    example: ['userId must be a number', 'itemId should not be empty'],
    isArray: true,
    required: false,
  })
  error?: string[];

  @ApiProperty({
    description: 'Timestamp when the error occurred',
    example: '2025-10-26T10:30:00.000Z',
  })
  timestamp: string;

  @ApiProperty({
    description: 'API path where the error occurred',
    example: '/api/orders',
  })
  path: string;
}

export class HealthResponseDto {
  @ApiProperty({
    description: 'Service health status',
    example: 'healthy',
  })
  status: string;

  @ApiProperty({
    description: 'Service name',
    example: 'notification',
  })
  service: string;

  @ApiProperty({
    description: 'Timestamp of the health check',
    example: '2025-10-26T10:30:00.000Z',
  })
  timestamp: string;
}