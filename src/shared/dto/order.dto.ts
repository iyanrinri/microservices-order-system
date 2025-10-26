import { IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateOrderDto {
  @ApiProperty({
    description: 'User ID who is placing the order',
    example: 1,
    type: Number,
  })
  @IsNumber()
  @IsNotEmpty()
  userId: number;

  @ApiProperty({
    description: 'Item ID to order',
    example: 'product-123',
    type: String,
  })
  @IsString()
  @IsNotEmpty()
  itemId: string;

  @ApiProperty({
    description: 'Quantity of items to order',
    example: 2,
    minimum: 1,
    type: Number,
  })
  @IsNumber()
  @Min(1)
  quantity: number;
}
