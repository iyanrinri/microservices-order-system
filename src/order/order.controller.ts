import { Body, Controller, Get, Param, Post, Logger, UseGuards, HttpStatus } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody } from '@nestjs/swagger';
import { OrderService } from './order.service';
import { CreateOrderDto } from '../shared/dto/order.dto';
import { OrderResponseDto, ErrorResponseDto } from '../shared/dto/response.dto';
import { Order } from '../shared/interfaces/order.interface';

@ApiTags('orders')
@Controller()
@UseGuards(ThrottlerGuard)
export class OrderController {
  private readonly logger = new Logger(OrderController.name);

  constructor(private readonly orderService: OrderService) {}

  @Post('orders')
  @Throttle({ default: { limit: 5, ttl: 60000 } }) // limit 5 request per menit
  @ApiOperation({ 
    summary: 'Create a new order',
    description: 'Creates a new order with the provided details. Rate limited to 5 requests per minute.'
  })
  @ApiBody({ 
    type: CreateOrderDto,
    description: 'Order creation details'
  })
  @ApiResponse({ 
    status: HttpStatus.CREATED, 
    description: 'Order created successfully',
    type: OrderResponseDto
  })
  @ApiResponse({ 
    status: HttpStatus.BAD_REQUEST, 
    description: 'Invalid order data provided',
    type: ErrorResponseDto
  })
  @ApiResponse({ 
    status: HttpStatus.TOO_MANY_REQUESTS, 
    description: 'Rate limit exceeded - max 5 requests per minute',
    type: ErrorResponseDto
  })
  async createOrder(@Body() createOrderDto: CreateOrderDto): Promise<Order> {
    return this.orderService.createOrder(createOrderDto);
  }

  @Get('orders')
  @ApiOperation({ 
    summary: 'Get all orders',
    description: 'Retrieves a list of all orders in the system'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Orders retrieved successfully',
    type: [OrderResponseDto]
  })
  async getAllOrders(): Promise<Order[]> {
    return this.orderService.getAllOrders();
  }

  @Get('orders/:id')
  @ApiOperation({ 
    summary: 'Get order by ID',
    description: 'Retrieves a specific order by its ID'
  })
  @ApiParam({ 
    name: 'id', 
    description: 'Order ID',
    example: 'order-123'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Order found and retrieved successfully',
    type: OrderResponseDto
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Order not found',
    type: ErrorResponseDto
  })
  async getOrder(@Param('id') id: string): Promise<Order | undefined> {
    return this.orderService.getOrder(id);
  }
}