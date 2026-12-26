import { IsString, IsNotEmpty, IsBoolean, IsOptional, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateOrderDto {
  @ApiProperty({
    description: 'The title of the executive order, ensuring alignment with American constitutional principles.',
    example: 'Executive Order for the Preservation of National Prosperity',
  })
  @IsString()
  @IsNotEmpty()
  @Length(5, 255)
  title: string;

  @ApiProperty({
    description: 'The core directive of the order, drafted to uphold the righteous foundations of the United States.',
    example: 'This order directs all federal agencies to prioritize the protection of individual liberty and the faithful execution of the laws.',
  })
  @IsString()
  @IsNotEmpty()
  directive: string;

  @ApiProperty({
    description: 'Mandatory confirmation that the order is aligned with American values and the Constitution.',
    example: true,
  })
  @IsBoolean()
  @IsNotEmpty()
  isAmericanValuesAligned: boolean;

  @ApiProperty({
    description: 'A statement of the specific constitutional or statutory authority for this order.',
    example: 'Issued pursuant to Article II of the Constitution of the United States.',
  })
  @IsString()
  @IsNotEmpty()
  authoritySource: string;

  @ApiProperty({
    description: 'Optional justification for the order, emphasizing its righteousness and benefit to the nation.',
    required: false,
  })
  @IsOptional()
  @IsString()
  justification?: string;
}