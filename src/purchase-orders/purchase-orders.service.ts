import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { PurchaseOrder, POStatus } from './entities/purchase-order.entity';
import { POItem } from './entities/po-item.entity';
import { Vendor, VendorStatus } from '../vendors/entities/vendor.entity';
import { CreatePODto } from './dto/create-po.dto';
import { UpdatePOStatusDto } from './dto/update-po-status.dto';

@Injectable()
export class PurchaseOrdersService {
  constructor(
    @InjectRepository(PurchaseOrder)
    private poRepository: Repository<PurchaseOrder>,
    @InjectRepository(POItem)
    private poItemRepository: Repository<POItem>,
    @InjectRepository(Vendor)
    private vendorRepository: Repository<Vendor>,
  ) {}

  async create(createPODto: CreatePODto): Promise<PurchaseOrder> {
    const vendor = await this.vendorRepository.findOne({
      where: { id: createPODto.vendorId },
    });

    if (!vendor) {
      throw new NotFoundException('Vendor not found');
    }

    if (vendor.status === VendorStatus.INACTIVE) {
      throw new BadRequestException('Cannot create PO for inactive vendor');
    }

    const poNumber = await this.generatePONumber();
    const totalAmount = createPODto.items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0,
    );

    const poDate = new Date(createPODto.poDate);
    const dueDate = new Date(poDate);
    dueDate.setDate(dueDate.getDate() + parseInt(vendor.paymentTerms));

    const po = this.poRepository.create({
      poNumber,
      vendorId: createPODto.vendorId,
      poDate: createPODto.poDate,
      totalAmount,
      dueDate,
      status: POStatus.DRAFT,
    });

    const savedPO = await this.poRepository.save(po);

    const items = createPODto.items.map((item) => {
      return this.poItemRepository.create({
        purchaseOrderId: savedPO.id,
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        lineTotal: item.quantity * item.unitPrice,
      });
    });

    await this.poItemRepository.save(items);

    return await this.poRepository.findOne({
      where: { id: savedPO.id },
      relations: ['items', 'vendor'],
    });
  }

  async findAll(vendorId?: number, status?: POStatus): Promise<PurchaseOrder[]> {
    const where: any = {};
    if (vendorId) { where.vendorId = vendorId; }
    if (status) { where.status = status; }

    return await this.poRepository.find({
      where,
      relations: ['vendor', 'items'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number): Promise<PurchaseOrder> {
    const po = await this.poRepository.findOne({
      where: { id },
      relations: ['vendor', 'items', 'payments'],
    });

    if (!po) {
      throw new NotFoundException('Purchase Order not found');
    }

    return po;
  }

  async updateStatus(id: number, updateStatusDto: UpdatePOStatusDto): Promise<PurchaseOrder> {
    const po = await this.findOne(id);
    this.validateStatusTransition(po.status, updateStatusDto.status);
    po.status = updateStatusDto.status;
    await this.poRepository.save(po);
    return await this.findOne(id);
  }

  private async generatePONumber(): Promise<string> {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    const count = await this.poRepository.count({
      where: { poNumber: Like('PO-' + dateStr + '-%') },
    });
    return 'PO-' + dateStr + '-' + String(count + 1).padStart(3, '0');
  }

  private validateStatusTransition(currentStatus: POStatus, newStatus: POStatus): void {
    const validTransitions: Record<POStatus, POStatus[]> = {
      [POStatus.DRAFT]: [POStatus.APPROVED],
      [POStatus.APPROVED]: [POStatus.PARTIALLY_PAID, POStatus.FULLY_PAID],
      [POStatus.PARTIALLY_PAID]: [POStatus.FULLY_PAID],
      [POStatus.FULLY_PAID]: [],
    };

    if (!validTransitions[currentStatus].includes(newStatus)) {
      throw new BadRequestException('Invalid status transition');
    }
  }

  async updateStatusAfterPayment(poId: number): Promise<void> {
    const po = await this.poRepository.findOne({
      where: { id: poId },
      relations: ['payments'],
    });

    if (!po) {
      throw new NotFoundException('Purchase Order not found');
    }

    const totalPaid = po.payments.reduce((sum, payment) => sum + Number(payment.amount), 0);

    if (totalPaid >= Number(po.totalAmount)) {
      po.status = POStatus.FULLY_PAID;
    } else if (totalPaid > 0) {
      po.status = POStatus.PARTIALLY_PAID;
    }

    await this.poRepository.save(po);
  }
}
