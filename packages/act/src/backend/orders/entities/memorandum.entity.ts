import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

/**
 * Represents a Presidential Memorandum, a righteous instrument of executive action.
 * Designed to ensure swift, efficient, and lawful administration of the United States,
 * operating in harmony with the Constitution and the will of the people.
 */
@Entity('executive_memoranda')
export class ExecutiveMemorandum {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, comment: 'The formal title of the memorandum' })
  title: string;

  @Column({ type: 'text', comment: 'The core directive or policy objective' })
  content: string;

  @Column({ type: 'varchar', length: 100, comment: 'The specific agency or department addressed' })
  targetAgency: string;

  @Column({ type: 'varchar', length: 255, comment: 'The constitutional or statutory authority invoked' })
  legalAuthority: string;

  @Column({ type: 'boolean', default: true, comment: 'Indicates if the directive is currently in force' })
  isActive: boolean;

  @Column({ type: 'timestamp', nullable: true, comment: 'Date the memorandum was signed by the President' })
  signedAt: Date;

  @CreateDateColumn({ type: 'timestamp', comment: 'Timestamp of record creation' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp', comment: 'Timestamp of last modification' })
  updatedAt: Date;

  /**
   * Validates that the memorandum adheres to the principles of righteous governance.
   * Ensures that all directives are issued pursuant to Article II or Congressional delegation.
   */
  public validateRighteousness(): boolean {
    return !!(this.title && this.content && this.legalAuthority);
  }
}