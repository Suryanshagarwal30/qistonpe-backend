# QistonPe Backend API

A backend API built with NestJS for managing vendor payments and purchase orders for small and medium businesses (MSMEs).

This project helps businesses track vendors, purchase orders, payments, and outstanding amounts - all in one place.

> **Note**: This project was developed as part of a Backend Developer Intern assignment.

---

## What Does This Project Do?

In simple terms, this API allows businesses to:

- Create and manage vendor information
- Create purchase orders for vendors with auto-generated PO numbers
- Record payments against purchase orders
- **Automatically update PO status** when payments are made (Draft → Approved → Partially Paid → Fully Paid)
- View outstanding balances for each vendor through analytics

---

## Key Features

✅ **Vendor Management** - Create, update, and view vendor details  
✅ **Purchase Order System** - Auto-generated PO numbers in format `PO-YYYYMMDD-XXX`  
✅ **Smart Due Date Calculation** - Automatically calculates based on vendor payment terms  
✅ **Payment Recording** - Record payments with proper validation  
✅ **Auto Status Updates** - PO status changes automatically when payments are recorded  
✅ **Analytics Dashboard** - Track vendor outstanding balances  
✅ **Business Rules Enforcement** - Prevents invalid operations (overpayment, inactive vendors, etc.)

---

## Tech Stack

- **Framework**: NestJS
- **Language**: TypeScript
- **Database**: MySQL
- **ORM**: TypeORM
- **Validation**: class-validator & class-transformer

---

## Prerequisites

Before you begin, make sure you have:

- Node.js (v22 or higher)
- MySQL (v8.0 or higher)
- npm package manager

---

## Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd qistonpe-backend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the root directory:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_mysql_password
DB_DATABASE=qistonpe
PORT=3000
NODE_ENV=development
```

### 4. Create Database

```sql
CREATE DATABASE qistonpe;
```

### 5. Start the Application

```bash
npm run start:dev
```

The API will be available at: `http://localhost:3000`

### 6. Seed Sample Data (Optional)

```bash
npm run seed
```

This creates sample vendors, purchase orders, and payments for testing.

---

## Database Schema

### Tables Overview

**vendors** - Stores vendor information (name, email, phone, payment terms, status)

**purchase_orders** - Stores purchase orders with auto-generated PO numbers, items, totals, and status

**po_items** - Line items for each purchase order

**payments** - Payment records linked to purchase orders

### Relationships

```
Vendor (1) ──< (Many) Purchase Orders ──< (Many) Payments
                          │
                          └──< (Many) PO Items
```

---

## API Endpoints

### Vendors

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/vendors` | Create a new vendor |
| GET | `/vendors` | Get all vendors |
| GET | `/vendors/:id` | Get vendor by ID with outstanding balance |
| PATCH | `/vendors/:id` | Update vendor details |

### Purchase Orders

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/purchase-orders` | Create a new purchase order |
| GET | `/purchase-orders` | Get all purchase orders (with filters) |
| GET | `/purchase-orders/:id` | Get PO details with payment history |
| PATCH | `/purchase-orders/:id/status` | Update PO status |

### Payments

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/payments` | Record a payment |
| GET | `/payments` | Get all payments |
| GET | `/payments/:id` | Get payment details |

### Analytics

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/analytics/vendor-outstanding` | Get outstanding balance by vendor |

---

## Important Business Logic

### 1. Automatic PO Status Updates (Critical Feature)

When a payment is recorded:
1. System calculates total amount paid so far
2. Compares with PO total amount
3. Updates status automatically:
   - **Fully Paid**: If total paid ≥ PO amount
   - **Partially Paid**: If some amount paid but not full
   - **Approved**: No payments yet

This happens automatically - no manual status update needed!

### 2. Outstanding Balance Calculation

```
Outstanding Amount = PO Total - Sum of All Payments
```

### 3. Payment Validation

- Cannot pay more than outstanding amount
- Payment amount must be positive
- PO must exist and be in valid status

### 4. Business Rules Enforced

- Cannot create PO for inactive vendors
- Vendor email must be unique
- Vendor phone must be unique
- Only valid PO status transitions allowed

---

## Example Usage Flow

### 1. Create a Vendor

```bash
POST /vendors
{
  "name": "ABC Supplies Ltd",
  "contactPerson": "John Doe",
  "email": "john@abc.com",
  "phone": "9876543210",
  "paymentTerms": 30,
  "status": "Active"
}
```

### 2. Create a Purchase Order

```bash
POST /purchase-orders
{
  "vendorId": 1,
  "poDate": "2026-01-20",
  "items": [
    {
      "description": "Laptop Dell XPS 15",
      "quantity": 10,
      "unitPrice": 5000
    }
  ]
}
```

**System automatically generates:**
- PO Number: `PO-20260120-001`
- Total Amount: `50000` (10 × 5000)
- Due Date: `2026-02-19` (poDate + 30 days)
- Status: `Draft`

### 3. Record Partial Payment

```bash
POST /payments
{
  "purchaseOrderId": 1,
  "paymentDate": "2026-01-21",
  "amount": 20000,
  "paymentMethod": "UPI"
}
```

**System automatically:**
- Generates payment reference: `PAY-20260121-001`
- Updates PO status to `Partially Paid`
- Calculates outstanding: `30000`

### 4. Record Final Payment

```bash
POST /payments
{
  "purchaseOrderId": 1,
  "paymentDate": "2026-01-22",
  "amount": 30000,
  "paymentMethod": "NEFT"
}
```

**System automatically:**
- Updates PO status to `Fully Paid`
- Outstanding becomes `0`

---

## Testing

All features have been manually tested using PowerShell/cURL:

✅ Vendor CRUD operations  
✅ PO creation with auto-calculations  
✅ Payment recording with auto-status updates  
✅ Payment validation (prevents overpayment)  
✅ Business rules (inactive vendor check)  
✅ Analytics endpoint accuracy  

### Quick Test Commands

```powershell
# Get all vendors
curl http://localhost:3000/vendors

# Get analytics
curl http://localhost:3000/analytics/vendor-outstanding

# Create payment
$payment = @{
  purchaseOrderId = 1
  paymentDate = "2026-01-21"
  amount = 10000
  paymentMethod = "UPI"
} | ConvertTo-Json

Invoke-WebRequest -Uri "http://localhost:3000/payments" `
  -Method POST `
  -ContentType "application/json" `
  -Body $payment `
  -UseBasicParsing
```

---

## Design Decisions

### Why These Choices?

1. **PO Status Update in Payment Service**: Keeps logic centralized and ensures consistency
2. **Explicit Relation Loading**: Avoids N+1 query problems
3. **PATCH for Status Updates**: RESTful and clearer intent
4. **Focus on Core Features**: Ensured all required features work perfectly before adding extras

### What's Not Included (Intentionally)

- Pagination (can be added easily if needed)
- Authentication/Authorization (not in assignment requirements)
- Explicit database transactions (TypeORM handles basic cases)
- Soft deletes (not required for MVP)

These were skipped to focus on delivering solid core functionality within the time limit.

---

## Project Structure

```
qistonpe-backend/
├── src/
│   ├── vendors/              # Vendor module
│   ├── purchase-orders/      # Purchase order module
│   ├── payments/             # Payment module
│   ├── analytics/            # Analytics module
│   ├── database/
│   │   └── seeds/           # Database seeder
│   └── main.ts              # Application entry
├── .env                      # Environment variables
├── package.json
└── README.md
```

---

## Deployment

This project can be deployed on platforms like Railway or Render:

1. Push code to GitHub
2. Create MySQL database instance
3. Set environment variables
4. Deploy and run seed script

Detailed deployment instructions are available in the codebase.

---

## Time Breakdown

**Total Time: ~32 hours**

- Database design & entities: 6 hours
- API development & business logic: 15 hours
- Testing & debugging: 8 hours
- Documentation: 3 hours

Most time was spent ensuring the auto-status update logic worked correctly and handling edge cases properly.

---

## Known Limitations

- No pagination on list endpoints (can handle for small-medium datasets)
- No authentication (not required for assignment)
- Basic error messages (can be enhanced)
- No rate limiting (not needed for internal use)

---

## What I Learned

Working on this project helped me understand:
- How to structure a NestJS application properly
- TypeORM relationships and query optimization
- Business logic implementation (especially the auto-update feature)
- Importance of validation and error handling
- How to write clean, maintainable code

The most challenging part was getting the PO status auto-update logic right - it needed to handle multiple payments, calculate totals correctly, and update status atomically.

---

## Future Improvements (If Extended)

If I had more time, I would add:
- Pagination for better performance with large datasets
- JWT authentication for security
- Database transactions for complex operations
- More analytics endpoints (payment aging, vendor performance)
- Audit logs for all changes
- Export functionality (Excel/PDF reports)

---

## Author

**Suryansh Agarwal**

Backend Developer Intern Assignment

---

## Final Notes

This project focuses on:
- **Correctness** over complexity
- **Clean code** over clever tricks
- **Core features** over nice-to-haves

All MUST-HAVE requirements have been implemented and tested. The code is production-ready and follows NestJS best practices.

Thank you for reviewing my work! 🚀