import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from './entities/payment.entity';
import { PurchaseOrder } from '../purchase-orders/entities/purchase-order.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PurchaseOrdersService } from '../purchase-orders/purchase-orders.service';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private paymentRepository: Repository<Payment>,
    @InjectRepository(PurchaseOrder)
    private poRepository: Repository<PurchaseOrder>,
    private purchaseOrdersService: PurchaseOrdersService,
  ) {}

  async create(createPaymentDto: CreatePaymentDto): Promise<Payment> {
    const po = await this.poRepository.findOne({
      where: { id: createPaymentDto.purchaseOrderId },
      relations: ['payments'],
    });

    if (!po) {
      throw new NotFoundException('Purchase Order not found');
    }

    const totalPaid = po.payments.reduce((sum, payment) => sum + Number(payment.amount), 0);
    const outstanding = Number(po.totalAmount) - totalPaid;

    if (createPaymentDto.amount > outstanding) {
      throw new BadRequestException('Payment exceeds outstanding amount');
    }

    if (createPaymentDto.amount <= 0) {
      throw new BadRequestException('Payment amount must be positive');
    }

    const paymentReference = await this.generatePaymentReference();

    const payment = this.paymentRepository.create({
      ...createPaymentDto,
      paymentReference,
    });

    const savedPayment = await this.paymentRepository.save(payment);
    await this.purchaseOrdersService.updateStatusAfterPayment(po.id);

    return await this.paymentRepository.findOne({
      where: { id: savedPayment.id },
      relations: ['purchaseOrder'],
    });
  }

  async findAll(): Promise<Payment[]> {
    return await this.paymentRepository.find({
      relations: ['purchaseOrder', 'purchaseOrder.vendor'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Payment> {
    const payment = await this.paymentRepository.findOne({
      where: { id },
      relations: ['purchaseOrder', 'purchaseOrder.vendor'],
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return payment;
  }

  private async generatePaymentReference(): Promise<string> {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    const count = await this.paymentRepository
      .createQueryBuilder('payment')
      .where('payment.payment_reference LIKE :pattern', { pattern: 'PAY-' + dateStr + '-%' })
      .getCount();
    return 'PAY-' + dateStr + '-' + String(count + 1).padStart(3, '0');
  }
}
