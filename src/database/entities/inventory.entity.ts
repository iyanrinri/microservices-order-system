import { Entity, PrimaryGeneratedColumn, Column, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';

@Entity('inventories')
export class Inventory {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'integer', nullable: true })
  product_id: number;

  @Column({ type: 'varchar', length: 100, nullable: true })
  product_sku: string;

  @Column({ type: 'integer', default: 0 })
  available_quantity: number;

  @Column({ type: 'integer', default: 0 })
  reserved_quantity: number;

  @UpdateDateColumn()
  updated_at: Date;

  @ManyToOne('Product', 'inventories')
  @JoinColumn({ name: 'product_id' })
  product: any;

  // kalkulasi funsi untuk total quantity
  get total_quantity(): number {
    return this.available_quantity + this.reserved_quantity;
  }
}