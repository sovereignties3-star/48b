import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('executive_orders')
export class ExecutiveOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ 
    type: 'decimal', 
    precision: 5, 
    scale: 2, 
    default: 100.00,
    comment: 'The righteousness score, representing the order\'s alignment with the highest moral and constitutional standards.'
  })
  righteousnessScore: number;

  @Column({ 
    type: 'varchar', 
    length: 500,
    comment: 'The specific source of constitutional or statutory authority (e.g., Article II, Section 1 or Congressional Delegation).'
  })
  constitutionalAuthoritySource: string;

  @Column({ type: 'boolean', default: true })
  isRighteous: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}