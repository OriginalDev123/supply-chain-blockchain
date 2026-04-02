const mongoose = require('mongoose');

const certificationSchema = new mongoose.Schema({
  productId: {
    type: Number,
    required: true,
    index: true
  },
  certification: {
    type: String,
    required: true
  },
  certificationName: {
    type: String,
    required: true
  },
  testResults: {
    type: String,
    default: ''
  },
  passed: {
    type: Boolean,
    default: true
  },
  inspector: {
    type: String,
    default: ''
  },
  inspectionDate: {
    type: String,
    default: ''
  },
  expiryDate: {
    type: String,
    default: ''
  },
  certificateNumber: {
    type: String,
    default: ''
  },
  inspectorAddress: {
    type: String,
    default: ''
  },
  blockchainTxHash: {
    type: String,
    default: ''
  },
  reportHash: {
    type: String,
    default: ''
  },
  isVerified: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

certificationSchema.index({ productId: 1, certification: 1 });

certificationSchema.statics.getByProduct = function (productId) {
  return this.find({ productId: productId }).sort({ createdAt: -1 });
};

certificationSchema.statics.getValidCertifications = function (productId) {
  return this.find({
    productId: productId,
    passed: true,
    isVerified: true
  });
};

module.exports = mongoose.model('Certification', certificationSchema);
