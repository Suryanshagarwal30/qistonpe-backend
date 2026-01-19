import { DataSource } from 'typeorm';
import { config } from 'dotenv';

config();

const dataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  username: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || 'qistonpe',
  entities: [__dirname + '/../../**/*.entity{.ts,.js}'],
  synchronize: false,
});

async function seed() {
  await dataSource.initialize();
  console.log('🌱 Starting seed...');

  await dataSource.query('SET FOREIGN_KEY_CHECKS = 0');
  await dataSource.query('TRUNCATE TABLE payments');
  await dataSource.query('TRUNCATE TABLE po_items');
  await dataSource.query('TRUNCATE TABLE purchase_orders');
  await dataSource.query('TRUNCATE TABLE vendors');
  await dataSource.query('SET FOREIGN_KEY_CHECKS = 1');

  // Create 5 vendors
  const vendors = [
    ['ABC Supplies Ltd', 'John Doe', 'john@abcsupplies.com', '9876543210', '30', 'Active'],
    ['XYZ Electronics', 'Jane Smith', 'jane@xyzelectronics.com', '9876543211', '15', 'Active'],
    ['Global Parts Inc', 'Mike Johnson', 'mike@globalparts.com', '9876543212', '45', 'Active'],
    ['Tech Solutions', 'Sarah Wilson', 'sarah@techsolutions.com', '9876543213', '7', 'Active'],
    ['Premium Hardware', 'Robert Brown', 'robert@premiumhw.com', '9876543214', '60', 'Inactive'],
  ];

  for (const v of vendors) {
    await dataSource.query(
      'INSERT INTO vendors (name, contact_person, email, phone, payment_terms, status) VALUES (?, ?, ?, ?, ?, ?)',
      v
    );
  }
  console.log('✅ Created 5 vendors');

  // Create POs
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
  
  const pos = [
    [`PO-${dateStr}-001`, 1, '2026-01-15', 50000, '2026-02-14', 'Approved'],
    [`PO-${dateStr}-002`, 1, '2026-01-16', 75000, '2026-02-15', 'Partially Paid'],
    [`PO-${dateStr}-003`, 2, '2026-01-10', 120000, '2026-01-25', 'Approved'],
    [`PO-${dateStr}-004`, 2, '2026-01-12', 95000, '2026-01-27', 'Fully Paid'],
    [`PO-${dateStr}-005`, 3, '2026-01-05', 200000, '2026-02-19', 'Partially Paid'],
  ];

  for (const po of pos) {
    await dataSource.query(
      'INSERT INTO purchase_orders (po_number, vendor_id, po_date, total_amount, due_date, status) VALUES (?, ?, ?, ?, ?, ?)',
      po
    );
  }
  console.log('✅ Created 5 purchase orders');

  // Create PO Items
  const items = [
    [1, 'Laptop Dell XPS 15', 10, 5000, 50000],
    [2, 'Monitor Samsung 27"', 25, 3000, 75000],
    [3, 'Keyboard Mechanical', 50, 1500, 75000],
    [3, 'Mouse Wireless', 50, 900, 45000],
    [4, 'USB Drives 64GB', 100, 950, 95000],
    [5, 'Printer HP LaserJet', 20, 10000, 200000],
  ];

  for (const item of items) {
    await dataSource.query(
      'INSERT INTO po_items (purchase_order_id, description, quantity, unit_price, line_total) VALUES (?, ?, ?, ?, ?)',
      item
    );
  }
  console.log('✅ Created PO items');

  // Create Payments
  const payments = [
    [`PAY-${dateStr}-001`, 2, '2026-01-17', 30000, 'NEFT', 'Partial payment 1'],
    [`PAY-${dateStr}-002`, 4, '2026-01-13', 95000, 'RTGS', 'Full payment'],
    [`PAY-${dateStr}-003`, 5, '2026-01-08', 100000, 'Cheque', 'Advance payment'],
  ];

  for (const p of payments) {
    await dataSource.query(
      'INSERT INTO payments (payment_reference, purchase_order_id, payment_date, amount, payment_method, notes) VALUES (?, ?, ?, ?, ?, ?)',
      p
    );
  }
  console.log('✅ Created 3 payments');

  console.log('\n🎉 Seed completed!');
  await dataSource.destroy();
  process.exit(0);
}

seed().catch((error) => {
  console.error('❌ Seed failed:', error);
  process.exit(1);
});
