import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  ParseIntPipe,
} from '@nestjs/common';
import { PurchaseOrdersService } from './purchase-orders.service';
import { CreatePODto } from './dto/create-po.dto';
import { UpdatePOStatusDto } from './dto/update-po-status.dto';
import { POStatus } from './entities/purchase-order.entity';

@Controller('purchase-orders')
export class PurchaseOrdersController {
  constructor(private readonly purchaseOrdersService: PurchaseOrdersService) {}

  @Post()
  create(@Body() createPODto: CreatePODto) {
    return this.purchaseOrdersService.create(createPODto);
  }

  @Get()
  findAll(@Query('vendorId') vendorId?: string, @Query('status') status?: POStatus) {
    const vendorIdNum = vendorId ? parseInt(vendorId) : undefined;
    return this.purchaseOrdersService.findAll(vendorIdNum, status);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.purchaseOrdersService.findOne(id);
  }

  @Patch(':id/status')
  updateStatus(@Param('id', ParseIntPipe) id: number, @Body() updateStatusDto: UpdatePOStatusDto) {
    return this.purchaseOrdersService.updateStatus(id, updateStatusDto);
  }
}
