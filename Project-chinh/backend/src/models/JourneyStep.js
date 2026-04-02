const mongoose = require('mongoose');

const journeySchema = new mongoose.Schema({
  productId: {
    type: Number,
    required: true,
    index: true
  },
  stepIndex: {
    type: Number,
    default: 0
  },
  status: {
    type: Number,
    required: true
  },
  statusName: {
    type: String,
    required: true
  },
  location: {
    type: String,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  operator: {
    type: String,
    default: ''
  },
  operatorAddress: {
    type: String,
    default: ''
  },
  operatorRole: {
    type: String,
    default: ''
  },
  temperature: {
    type: Number,
    default: null
  },
  humidity: {
    type: Number,
    default: null
  },
  notes: {
    type: String,
    default: ''
  },
  imageHash: {
    type: String,
    default: ''
  },
  blockchainTxHash: {
    type: String,
    default: ''
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  verifiedAt: {
    type: Date
  }
}, {
  timestamps: true
});

journeySchema.index({ productId: 1, stepIndex: 1 });
journeySchema.index({ blockchainTxHash: 1 });

journeySchema.statics.getProductJourney = function (productId) {
  return this.find({ productId: productId })
    .sort({ stepIndex: 1 })
    .exec();
};

module.exports = mongoose.model('JourneyStep', journeySchema);
