import { IsEnum, IsNotEmpty } from 'class-validator';
import { POStatus } from '../entities/purchase-order.entity';

export class UpdatePOStatusDto {
  @IsNotEmpty()
  @IsEnum(POStatus)
  status: POStatus;
}
