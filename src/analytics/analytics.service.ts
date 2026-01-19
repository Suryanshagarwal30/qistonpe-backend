import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vendor } from '../vendors/entities/vendor.entity';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(Vendor)
    private vendorRepository: Repository<Vendor>,
  ) {}

  async getVendorOutstanding() {
    const result = await this.vendorRepository
      .createQueryBuilder('v')
      .leftJoin('v.purchaseOrders', 'po')
      .leftJoin('po.payments', 'p')
      .select('v.id', 'vendorId')
      .addSelect('v.name', 'vendorName')
      .addSelect('v.email', 'vendorEmail')
      .addSelect('COALESCE(SUM(po.total_amount), 0) - COALESCE(SUM(p.amount), 0)', 'outstanding')
      .groupBy('v.id')
      .getRawMany();

    return result.map((r) => ({
      vendorId: r.vendorId,
      vendorName: r.vendorName,
      vendorEmail: r.vendorEmail,
      outstanding: parseFloat(r.outstanding) || 0,
    }));
  }
}
