const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  productId: {
    type: Number,
    required: true,
    index: true
  },
  productName: {
    type: String,
    required: true
  },
  buyer: {
    type: String,
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  paymentMethod: {
    type: String,
    enum: ['bank_transfer', 'cash', 'e_wallet', 'card'],
    default: 'bank_transfer'
  },
  transactionId: {
    type: String,
    unique: true,
    sparse: true
  },
  bankAccount: {
    type: String,
    default: ''
  },
  bankName: {
    type: String,
    default: ''
  },
  accountName: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'refunded'],
    default: 'completed'
  },
  recordedBy: {
    type: String,
    default: 'Unknown'
  },
  recordedByAddress: {
    type: String,
    default: ''
  },
  qrCodeHash: {
    type: String,
    default: ''
  },
  blockchainTxHash: {
    type: String,
    default: ''
  },
  isImmutable: {
    type: Boolean,
    default: false
  },
  confirmedAt: {
    type: Date
  }
}, {
  timestamps: true
});

paymentSchema.pre('save', function (next) {
  if (this.status === 'completed' && !this.isImmutable) {
    this.isImmutable = true;
    this.confirmedAt = new Date();
  }
  next();
});

paymentSchema.methods.canModify = function () {
  return !this.isImmutable;
};

paymentSchema.statics.findByProduct = function (productId) {
  return this.find({ productId: productId }).sort({ createdAt: -1 });
};

paymentSchema.statics.getTotalRevenue = function () {
  return this.aggregate([
    { $match: { status: 'completed' } },
    { $group: { _id: null, total: { $sum: '$amount' } } }
  ]);
};

module.exports = mongoose.model('Payment', paymentSchema);
