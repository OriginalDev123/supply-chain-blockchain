require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Payment = require('../models/Payment');
const JourneyStep = require('../models/JourneyStep');
const Certification = require('../models/Certification');
const Participant = require('../models/Participant');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/supply_chain_db';

const STATUS_NAMES = [
  'Created', 'Farming', 'Harvested', 'InTransit', 'AtWarehouse', 'AtRetailer', 'Sold'
];

const CERT_TYPES = ['None', 'VietGAP', 'GlobalGAP', 'Organic', 'ISO22000', 'HACCP'];
const LOCATIONS = [
  'Dalat, Lam Dong', 'Mekong Delta, Can Tho', 'Sa Dec, Dong Thap',
  'Hue, Thua Thien Hue', 'Nghe An', 'Lam Dong',
  'Ho Chi Minh City Warehouse', 'Hanoi Distribution Center',
  'Central Retail, HCM', 'Co.opmart, HCM'
];
const OPERATORS = [
  { name: 'Nguyen Van A', address: '0x1234...', role: 'PRODUCER' },
  { name: 'Tran Thi B', address: '0x5678...', role: 'PRODUCER' },
  { name: 'Le Van C', address: '0x9ABC...', role: 'INTERMEDIARY' },
  { name: 'Pham Thi D', address: '0xDEF0...', role: 'RETAILER' },
  { name: 'Hoang Van E', address: '0x1111...', role: 'END_USER' }
];
const PAYMENT_METHODS = ['bank_transfer', 'cash', 'e_wallet', 'card'];
const BANK_NAMES = ['Vietcombank', 'VietinBank', 'BIDV', 'Agribank', 'TPBank'];
const BUYER_NAMES = [
  'Nguyen Van X', 'Tran Thi Y', 'Le Van Z', 'Pham Thi W',
  'Hoang Van Q', 'Do Thi K', 'Bui Van L', 'Dang Thi M'
];

const PRODUCTS = [
  { productId: 1, productName: 'Rau Muong Huu Chi', seedType: 'Rau Muong', price: 25000, weight: '5kg', origin: 'Dalat, Lam Dong', cert: 'VietGAP' },
  { productId: 2, productName: 'Ca Chua Dalat', seedType: 'Ca Chua Cherry', price: 45000, weight: '10kg', origin: 'Dalat, Lam Dong', cert: 'Organic' },
  { productId: 3, productName: 'Hoa Atiso', seedType: 'Atiso Do', price: 120000, weight: '3kg', origin: 'Dalat, Lam Dong', cert: 'GlobalGAP' },
  { productId: 4, productName: 'Bap Cai Tay Ninh', seedType: 'Bap Cai Xanh', price: 18000, weight: '8kg', origin: 'Tay Ninh', cert: 'VietGAP' },
  { productId: 5, productName: 'Ca Rot My', seedType: 'Ca Rot', price: 22000, weight: '6kg', origin: 'Mekong Delta, Can Tho', cert: 'None' },
  { productId: 6, productName: 'Dua Leo Ha Tien', seedType: 'Dua Leo', price: 15000, weight: '10kg', origin: 'Kien Giang', cert: 'HACCP' },
  { productId: 7, productName: 'Nam Kim Cham', seedType: 'Nam Kim', price: 350000, weight: '1kg', origin: 'Lam Dong', cert: 'ISO22000' },
  { productId: 8, productName: 'Rau Song O Hai', seedType: 'Rau Song', price: 30000, weight: '4kg', origin: 'Ca Mau', cert: 'Organic' },
  { productId: 9, productName: 'Man Moi Nghe An', seedType: 'Man Tuoi', price: 85000, weight: '15kg', origin: 'Nghe An', cert: 'VietGAP' },
  { productId: 10, productName: 'Chanh Day Ha Giang', seedType: 'Chanh', price: 20000, weight: '7kg', origin: 'Ha Giang', cert: 'None' }
];

function randomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

function generateTransactionId() {
  return 'TXN-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6).toUpperCase();
}

function generateBlockchainHash() {
  return '0x' + Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
}

async function seedProducts() {
  console.log('🌱 Seeding Products...');
  const now = new Date();
  const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

  for (const p of PRODUCTS) {
    const status = Math.floor(Math.random() * 7);
    const createdAt = randomDate(thirtyDaysAgo, now);

    const product = new Product({
      productId: p.productId,
      productName: p.productName,
      seedType: p.seedType,
      imageHash: generateBlockchainHash(),
      farmingLog: `Gieo hat ${p.seedType} ngay ${createdAt.toLocaleDateString('vi-VN')}.`,
      harvestDate: new Date(createdAt.getTime() + 45 * 24 * 60 * 60 * 1000).toLocaleDateString('vi-VN'),
      producerAddress: OPERATORS[0].address,
      producerName: OPERATORS[0].name,
      status,
      statusName: STATUS_NAMES[status],
      temperature: Math.floor(Math.random() * 10) + 20,
      humidity: Math.floor(Math.random() * 30) + 60,
      currentLocation: LOCATIONS[status] || LOCATIONS[0],
      certification: p.cert,
      price: p.price,
      weight: p.weight,
      origin: p.origin,
      blockchainTxHash: generateBlockchainHash(),
      isOnChain: true,
      createdAtChain: createdAt
    });

    await product.save();
    console.log(`  ✅ Product #${p.productId}: ${p.productName} (${STATUS_NAMES[status]})`);
  }
}

async function seedParticipants() {
  console.log('\n👥 Seeding Participants...');
  const addresses = [
    '0x1234567890abcdef1234567890abcdef12345678',
    '0xabcdef1234567890abcdef1234567890abcdef12',
    '0x9876543210fedcba9876543210fedcba98765432',
    '0xfedcba9876543210fedcba9876543210fedcba98',
    '0x1111222233334444555566667777888899990000'
  ];
  const roles = ['PRODUCER', 'PRODUCER', 'INTERMEDIARY', 'RETAILER', 'END_USER'];

  for (let i = 0; i < OPERATORS.length; i++) {
    const p = new Participant({
      walletAddress: addresses[i],
      name: OPERATORS[i].name,
      email: OPERATORS[i].name.toLowerCase().replace(/ /g, '.') + '@supplychain.vn',
      phone: '09' + Math.floor(Math.random() * 90000000 + 10000000),
      location: LOCATIONS[i],
      role: roles[i],
      isActive: true,
      isVerified: true,
      registeredAtChain: new Date(),
      totalProductsHandled: Math.floor(Math.random() * 50) + 10
    });
    await p.save();
    console.log(`  ✅ ${OPERATORS[i].name} (${roles[i]})`);
  }
}

async function seedJourneySteps() {
  console.log('\n🗺️ Seeding Journey Steps...');
  for (const p of PRODUCTS) {
    const stepsCount = p.productId % 7 + 1;
    for (let s = 0; s < stepsCount; s++) {
      const step = new JourneyStep({
        productId: p.productId,
        stepIndex: s,
        status: s,
        statusName: STATUS_NAMES[s],
        location: LOCATIONS[s] || 'Unknown',
        description: `Buoc ${s + 1}: ${STATUS_NAMES[s]} - ${p.productName}`,
        operator: OPERATORS[s % OPERATORS.length].name,
        operatorAddress: OPERATORS[s % OPERATORS.length].address,
        operatorRole: OPERATORS[s % OPERATORS.length].role,
        temperature: s >= 3 ? Math.floor(Math.random() * 10) + 20 : null,
        humidity: s >= 3 ? Math.floor(Math.random() * 30) + 60 : null,
        blockchainTxHash: generateBlockchainHash(),
        isVerified: true,
        verifiedAt: new Date()
      });
      await step.save();
    }
    console.log(`  ✅ Product #${p.productId}: ${stepsCount} journey steps`);
  }
}

async function seedCertifications() {
  console.log('\n📜 Seeding Certifications...');
  for (const p of PRODUCTS) {
    if (p.cert !== 'None') {
      const cert = new Certification({
        productId: p.productId,
        certification: p.cert,
        certificationName: `${p.cert} Certified`,
        testResults: `All quality tests passed. Safe for consumption.`,
        passed: true,
        inspector: 'Inspector ABC',
        inspectionDate: new Date().toLocaleDateString('vi-VN'),
        expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toLocaleDateString('vi-VN'),
        certificateNumber: `CERT-${p.productId}-${Date.now().toString(36).toUpperCase()}`,
        inspectorAddress: '0xINSPECTOR1234567890abcdef',
        blockchainTxHash: generateBlockchainHash(),
        reportHash: generateBlockchainHash(),
        isVerified: true
      });
      await cert.save();
      console.log(`  ✅ Product #${p.productId}: ${p.cert} certification`);
    }
  }
}

async function seedPayments() {
  console.log('\n💳 Seeding Payments...');
  const completedProducts = PRODUCTS.filter(p => p.productId % 2 === 0);
  for (const p of completedProducts) {
    const payment = new Payment({
      productId: p.productId,
      productName: p.productName,
      buyer: BUYER_NAMES[p.productId % BUYER_NAMES.length],
      amount: p.price * Math.floor(Math.random() * 3 + 1),
      paymentMethod: PAYMENT_METHODS[p.productId % PAYMENT_METHODS.length],
      transactionId: generateTransactionId(),
      bankAccount: Math.floor(Math.random() * 9000000000 + 1000000000).toString(),
      bankName: BANK_NAMES[p.productId % BANK_NAMES.length],
      accountName: 'Supply Chain Co.',
      description: `Thanh toan san pham ${p.productName}`,
      status: 'completed',
      recordedBy: OPERATORS[p.productId % OPERATORS.length].name,
      recordedByAddress: OPERATORS[p.productId % OPERATORS.length].address,
      blockchainTxHash: generateBlockchainHash(),
      isImmutable: true,
      confirmedAt: new Date()
    });
    await payment.save();
    console.log(`  ✅ Payment for Product #${p.productId}: ${payment.amount.toLocaleString('vi-VN')} VND`);
  }
}

async function seed() {
  try {
    console.log('========================================');
    console.log('  🚀 SEEDING MONGODB DATABASE');
    console.log('  Blockchain Supply Chain - Sample Data');
    console.log('========================================\n');

    console.log(`📡 Connecting to MongoDB: ${MONGO_URI}`);
    await mongoose.connect(MONGO_URI);
    console.log('✅ MongoDB connected\n');

    console.log('⚠️  Clearing existing data...');
    await Promise.all([
      Product.deleteMany({}),
      Payment.deleteMany({}),
      JourneyStep.deleteMany({}),
      Certification.deleteMany({}),
      Participant.deleteMany({})
    ]);
    console.log('✅ Old data cleared\n');

    await seedProducts();
    await seedParticipants();
    await seedJourneySteps();
    await seedCertifications();
    await seedPayments();

    console.log('\n========================================');
    console.log('  ✅ SEEDING COMPLETE!');
    console.log('========================================');
    console.log('\n📊 Summary:');
    console.log(`   - Products: ${PRODUCTS.length}`);
    console.log(`   - Participants: ${OPERATORS.length}`);
    console.log(`   - Journey Steps: Multiple per product`);
    console.log(`   - Certifications: ${PRODUCTS.filter(p => p.cert !== 'None').length}`);
    console.log(`   - Payments: ${PRODUCTS.filter(p => p.productId % 2 === 0).length}`);
    console.log('\n🌐 Backend API: http://localhost:5000/api/');
    console.log('💰 Payments API: http://localhost:5000/api/payments');
    console.log('📦 Products API: http://localhost:5000/api/products');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err.message);
    process.exit(1);
  }
}

seed();
