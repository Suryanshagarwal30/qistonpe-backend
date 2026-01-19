import {
  IsNotEmpty,
  IsNumber,
  IsDateString,
  IsArray,
  ValidateNested,
  ArrayMinSize,
  IsString,
  IsPositive,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class POItemDto {
  @IsNotEmpty()
  @IsString()
  description: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  quantity: number;

  @IsNotEmpty()
  @IsNumber()
  @IsPositive()
  unitPrice: number;
}

export class CreatePODto {
  @IsNotEmpty()
  @IsNumber()
  vendorId: number;

  @IsNotEmpty()
  @IsDateString()
  poDate: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => POItemDto)
  items: POItemDto[];
}
