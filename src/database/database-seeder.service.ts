import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product, Inventory, User } from './entities';

@Injectable()
export class DatabaseSeederService implements OnModuleInit {
  private readonly logger = new Logger(DatabaseSeederService.name);

  constructor(
    @InjectRepository(Product)
    private productRepository: Repository<Product>,
    
    @InjectRepository(Inventory)
    private inventoryRepository: Repository<Inventory>,

    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async onModuleInit() {
    await this.seedDatabase();
  }

  private async seedDatabase() {
    try {
      // Check if data already exists
      const existingProducts = await this.productRepository.count();
      const existingUsers = await this.userRepository.count();
      
      if (existingProducts > 0 && existingUsers > 0) {
        this.logger.log('Database already has data, skip this proses');
        return;
      }

      if (existingUsers === 0) {
        await this.seedUsers();
      }

      if (existingProducts === 0) {
        await this.seedProductsAndInventory();
      }

      this.logger.log('Database seeding completed successfully');
    } catch (error) {
      this.logger.error('Failed to seed database:', error);
    }
  }

  private async seedUsers() {
    const usersData = [
      { username: 'user001', email: 'user1@email.com', full_name: 'User One', phone: '+62812345678' },
      { username: 'user002', email: 'user2@email.com', full_name: 'User Two', phone: '+62812345679' },
      { username: 'user003', email: 'user3@email.com', full_name: 'User Three', phone: '+62812345680' },
      { username: 'user004', email: 'user4@email.com', full_name: 'User Four', phone: '+62812345681' },
      { username: 'user005', email: 'user5@email.com', full_name: 'User Five', phone: '+62812345682' },
    ];

    for (const userData of usersData) {
      const user = this.userRepository.create({
        username: userData.username,
        email: userData.email,
        full_name: userData.full_name,
        phone: userData.phone,
        is_active: true,
      });
      
      const savedUser = await this.userRepository.save(user);
      this.logger.log(`Created user: ${savedUser.username} (${savedUser.email})`);
    }
  }

  private async seedProductsAndInventory() {
    const productsData = [
      { sku: 'PROD-001', name: 'Wheel 17-inch Batlax 180/55', description: 'Tire for sport bikes', unit: 'pcs', stock: 10 },
      { sku: 'PROD-002', name: 'Exhaust Akrapovic', description: 'Knalpot Racing Akrapovic', unit: 'pcs', stock: 50 },
      { sku: 'PROD-003', name: 'Brembo Brake Pads', description: 'Brembo brake pads', unit: 'pcs', stock: 25 },
      { sku: 'PROD-004', name: 'LED Lamp Rear', description: 'LED Lamp for motorcycles', unit: 'pcs', stock: 8 },
      { sku: 'PROD-005', name: 'Stop Lamp', description: 'Stop Lamp for motorcycles', unit: 'pcs', stock: 15 },
    ];

    for (const productData of productsData) {
      const product = this.productRepository.create({
        sku: productData.sku,
        name: productData.name,
        description: productData.description,
        unit: productData.unit,
        is_active: true,
      });
      
      const savedProduct = await this.productRepository.save(product);
      const inventory = this.inventoryRepository.create({
        product_id: savedProduct.id,
        product_sku: savedProduct.sku,
        available_quantity: productData.stock,
        reserved_quantity: 0,
        product: savedProduct,
      });
      
      await this.inventoryRepository.save(inventory);
      
      this.logger.log(`Created product: ${savedProduct.sku} with ${productData.stock} units in stock`);
    }
  }
}