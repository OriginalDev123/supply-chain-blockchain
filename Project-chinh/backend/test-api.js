const fs = require('fs');
const path = require('path');

const BACKEND_DIR = path.join(__dirname, '..', '..', '..', '..', '..', '..', '..', '..', 'DEMO1', 'Project-chinh', 'backend');
const BASE = 'http://localhost:5000/api';

const curl = `
# ============================================================
#  TEST MONGODB API - Blockchain Supply Chain
# ============================================================

# 1. Check server health
curl -X GET http://localhost:5000/api/health

# ============================================================
#  PRODUCTS API
# ============================================================

# 2. Get all products
curl -X GET "${BASE}/products"

# 3. Get product by ID
curl -X GET "${BASE}/products/1"

# 4. Get products by status (0=Created, 6=Sold)
curl -X GET "${BASE}/products?status=4"

# 5. Get product statistics
curl -X GET "${BASE}/products/stats"

# 6. Create new product
curl -X POST "${BASE}/products" \\
  -H "Content-Type: application/json" \\
  -d '{
    "productId": 99,
    "productName": "Rau Cu Qua Test",
    "seedType": "Rau Cu",
    "status": 1,
    "statusName": "Farming",
    "price": 30000,
    "origin": "Da Lat"
  }'

# ============================================================
#  PAYMENTS API
# ============================================================

# 7. Get all payments
curl -X GET "${BASE}/payments"

# 8. Get payments by product
curl -X GET "${BASE}/payments/product/2"

# 9. Get payment statistics
curl -X GET "${BASE}/payments/stats"

# 10. Create new payment (becomes IMMUTABLE after save)
curl -X POST "${BASE}/payments" \\
  -H "Content-Type: application/json" \\
  -d '{
    "productId": 5,
    "productName": "Ca Rot My",
    "buyer": "Nguyen Van Test",
    "amount": 150000,
    "paymentMethod": "bank_transfer",
    "transactionId": "TXN-TEST-001",
    "bankName": "Vietcombank",
    "accountName": "Supply Chain Co.",
    "status": "completed",
    "recordedBy": "Admin",
    "recordedByAddress": "0x0000"
  }'

# 11. Try to DELETE immutable payment (should fail with 403)
curl -X DELETE "${BASE}/payments/<PAYMENT_ID>"

# ============================================================
#  JOURNEY API
# ============================================================

# 12. Get journey steps for product
curl -X GET "${BASE}/journey/product/1"

# 13. Add new journey step
curl -X POST "${BASE}/journey" \\
  -H "Content-Type: application/json" \\
  -d '{
    "productId": 5,
    "stepIndex": 3,
    "status": 3,
    "statusName": "InTransit",
    "location": "Highway 1A",
    "description": "Dang van chuyen",
    "operator": "Le Van C",
    "operatorAddress": "0x9ABC...",
    "operatorRole": "INTERMEDIARY",
    "temperature": 24,
    "humidity": 72,
    "blockchainTxHash": "0xabc123"
  }'

# ============================================================
#  CERTIFICATIONS API
# ============================================================

# 14. Get all certifications
curl -X GET "${BASE}/certifications"

# 15. Get certifications for a product
curl -X GET "${BASE}/certifications/product/2"

# 16. Add new certification
curl -X POST "${BASE}/certifications" \\
  -H "Content-Type: application/json" \\
  -d '{
    "productId": 10,
    "certification": "VietGAP",
    "certificationName": "VietGAP Certified",
    "testResults": "All tests passed",
    "passed": true,
    "inspector": "Inspector XYZ",
    "inspectionDate": "2026-04-01",
    "blockchainTxHash": "0xdef456"
  }'

# ============================================================
#  PARTICIPANTS API
# ============================================================

# 17. Get all participants
curl -X GET "${BASE}/participants"

# 18. Get participants by role
curl -X GET "${BASE}/participants/role/PRODUCER"

# 19. Get participant by wallet
curl -X GET "${BASE}/participants/wallet/0x1234567890abcdef1234567890abcdef12345678"

# 20. Register new participant
curl -X POST "${BASE}/participants" \\
  -H "Content-Type: application/json" \\
  -d '{
    "walletAddress": "0xNEWWALLET1234567890abcdefabcdefabcdef",
    "name": "Test Farmer",
    "email": "farmer@test.vn",
    "phone": "0912345678",
    "location": "Dalat",
    "role": "PRODUCER",
    "isActive": true
  }'

# ============================================================
#  MONGODB COMMANDS (run in mongo shell)
# ============================================================

# mongo --quiet mongodb://localhost:27017/supply_chain_db

# db.payments.find({})
# db.payments.find({ status: "completed" }).sort({ amount: -1 })
# db.payments.findOne({ _id: ObjectId("...") })

# Check if a payment is immutable:
# db.payments.find({}, { productName: 1, amount: 1, isImmutable: 1, confirmedAt: 1 })

# db.products.find({ status: { $gte: 4, $lte: 6 } })
# db.products.getIndexes()
`;

const filePath = path.join(BACKEND_DIR, 'test-api.sh');
fs.writeFileSync(filePath, curl.trim());
console.log('✅ Created:', filePath);
console.log('\n' + curl.trim());
