import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product, Inventory, User, Order } from './entities';
import { DatabaseSeederService } from './database-seeder.service';
import * as dotenv from 'dotenv';
dotenv.config();

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DATABASE_HOST || 'postgres',
      port: parseInt(process.env.DATABASE_PORT || '5432'),
      username: process.env.DATABASE_USER || 'logique_user',
      password: process.env.DATABASE_PASSWORD || 'logique_pass',
      database: process.env.DATABASE_NAME || 'logique_db',
      entities: [Product, Inventory, User, Order],
      synchronize: process.env.DATABASE_SYNC === undefined || process.env.DATABASE_SYNC === '' ? true : process.env.DATABASE_SYNC === 'true',
      logging: false,
    }),
    TypeOrmModule.forFeature([Product, Inventory, User, Order]),
  ],
  providers: [DatabaseSeederService],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}