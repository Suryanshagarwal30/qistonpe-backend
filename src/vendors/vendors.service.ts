import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vendor } from './entities/vendor.entity';
import { CreateVendorDto } from './dto/create-vendor.dto';
import { UpdateVendorDto } from './dto/update-vendor.dto';

@Injectable()
export class VendorsService {
  constructor(
    @InjectRepository(Vendor)
    private vendorRepository: Repository<Vendor>,
  ) {}

  async create(createVendorDto: CreateVendorDto): Promise<Vendor> {
    const existingName = await this.vendorRepository.findOne({
      where: { name: createVendorDto.name },
    });
    if (existingName) {
      throw new ConflictException('Vendor name already exists');
    }

    const existingEmail = await this.vendorRepository.findOne({
      where: { email: createVendorDto.email },
    });
    if (existingEmail) {
      throw new ConflictException('Email already exists');
    }

    const vendor = this.vendorRepository.create(createVendorDto);
    return await this.vendorRepository.save(vendor);
  }

  async findAll(): Promise<Vendor[]> {
    return await this.vendorRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Vendor> {
    const vendor = await this.vendorRepository.findOne({
      where: { id },
      relations: ['purchaseOrders', 'purchaseOrders.payments'],
    });

    if (!vendor) {
      throw new NotFoundException('Vendor not found');
    }

    return vendor;
  }

  async update(id: number, updateVendorDto: UpdateVendorDto): Promise<Vendor> {
    const vendor = await this.findOne(id);

    if (updateVendorDto.name && updateVendorDto.name !== vendor.name) {
      const existingName = await this.vendorRepository.findOne({
        where: { name: updateVendorDto.name },
      });
      if (existingName) {
        throw new ConflictException('Vendor name already exists');
      }
    }

    if (updateVendorDto.email && updateVendorDto.email !== vendor.email) {
      const existingEmail = await this.vendorRepository.findOne({
        where: { email: updateVendorDto.email },
      });
      if (existingEmail) {
        throw new ConflictException('Email already exists');
      }
    }

    Object.assign(vendor, updateVendorDto);
    return await this.vendorRepository.save(vendor);
  }
}
