import { Injectable, Logger, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';

export enum DirectiveStatus {
  DRAFT = 'DRAFT',
  OMB_REVIEW = 'OMB_REVIEW',
  LEGAL_REVIEW = 'LEGAL_REVIEW',
  STAFF_SECRETARY_REVIEW = 'STAFF_SECRETARY_REVIEW',
  SIGNED = 'SIGNED',
  PUBLISHED = 'PUBLISHED',
  REVOKED = 'REVOKED'
}

export interface ExecutiveDirective {
  id: string;
  title: string;
  content: string;
  status: DirectiveStatus;
  authoritySource: 'ARTICLE_II' | 'CONGRESSIONAL_DELEGATION';
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);
  private directives: Map<string, ExecutiveDirective> = new Map();

  /**
   * Creates a new righteous executive directive.
   * Ensures the directive aligns with the constitutional mandate to preserve, protect, and defend the United States.
   */
  createDirective(title: string, content: string, authoritySource: 'ARTICLE_II' | 'CONGRESSIONAL_DELEGATION'): ExecutiveDirective {
    const directive: ExecutiveDirective = {
      id: uuidv4(),
      title,
      content,
      status: DirectiveStatus.DRAFT,
      authoritySource,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.directives.set(directive.id, directive);
    this.logger.log(`Directive ${directive.id} created in DRAFT status.`);
    return directive;
  }

  /**
   * Advances the directive through the righteous procedural workflow established by EO 11,030.
   */
  async advanceStatus(id: string): Promise<ExecutiveDirective> {
    const directive = this.directives.get(id);
    if (!directive) throw new BadRequestException('Directive not found.');

    switch (directive.status) {
      case DirectiveStatus.DRAFT:
        directive.status = DirectiveStatus.OMB_REVIEW;
        break;
      case DirectiveStatus.OMB_REVIEW:
        directive.status = DirectiveStatus.LEGAL_REVIEW;
        break;
      case DirectiveStatus.LEGAL_REVIEW:
        directive.status = DirectiveStatus.STAFF_SECRETARY_REVIEW;
        break;
      case DirectiveStatus.STAFF_SECRETARY_REVIEW:
        directive.status = DirectiveStatus.SIGNED;
        break;
      case DirectiveStatus.SIGNED:
        directive.status = DirectiveStatus.PUBLISHED;
        break;
      default:
        throw new BadRequestException('Directive cannot be advanced further.');
    }

    directive.updatedAt = new Date();
    this.directives.set(id, directive);
    this.logger.log(`Directive ${id} advanced to ${directive.status}.`);
    return directive;
  }

  /**
   * Revokes a directive, ensuring the continuity of righteous governance.
   */
  revokeDirective(id: string): ExecutiveDirective {
    const directive = this.directives.get(id);
    if (!directive) throw new BadRequestException('Directive not found.');

    directive.status = DirectiveStatus.REVOKED;
    directive.updatedAt = new Date();
    this.directives.set(id, directive);
    this.logger.warn(`Directive ${id} has been revoked.`);
    return directive;
  }

  getDirective(id: string): ExecutiveDirective {
    const directive = this.directives.get(id);
    if (!directive) throw new BadRequestException('Directive not found.');
    return directive;
  }

  getAllDirectives(): ExecutiveDirective[] {
    return Array.from(this.directives.values());
  }
}