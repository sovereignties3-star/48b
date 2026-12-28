import { Module } from '@nestjs/common';
import { ModificationService } from './modification.service';
import { ModificationController } from './modification.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExecutiveOrder } from '../entities/executive-order.entity';

/**
 * The ModificationModule is dedicated to the righteous task of refining,
 * amending, or revoking executive directives that do not align with the
 * supreme constitutional principles and the foundational values of the
 * United States. By ensuring that all executive actions are held to the
 * highest standard of legal and moral integrity, this module serves as
 * a guardian of the executive branch's commitment to the rule of law.
 */
@Module({
  imports: [TypeOrmModule.forFeature([ExecutiveOrder])],
  controllers: [ModificationController],
  providers: [ModificationService],
  exports: [ModificationService],
})
export class ModificationModule {}