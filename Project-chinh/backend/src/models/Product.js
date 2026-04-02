const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  productId: {
    type: Number,
    required: true,
    unique: true,
    index: true
  },
  productName: {
    type: String,
    required: true
  },
  seedType: {
    type: String,
    default: ''
  },
  imageHash: {
    type: String,
    default: ''
  },
  farmingLog: {
    type: String,
    default: ''
  },
  harvestDate: {
    type: String,
    default: ''
  },
  producerAddress: {
    type: String,
    default: ''
  },
  producerName: {
    type: String,
    default: ''
  },
  status: {
    type: Number,
    default: 0
  },
  statusName: {
    type: String,
    default: 'Created'
  },
  temperature: {
    type: Number,
    default: 0
  },
  humidity: {
    type: Number,
    default: 0
  },
  currentLocation: {
    type: String,
    default: ''
  },
  certification: {
    type: String,
    default: 'None'
  },
  price: {
    type: Number,
    default: 0
  },
  weight: {
    type: String,
    default: ''
  },
  origin: {
    type: String,
    default: ''
  },
  blockchainTxHash: {
    type: String,
    default: ''
  },
  isOnChain: {
    type: Boolean,
    default: false
  },
  createdAtChain: {
    type: Date
  }
}, {
  timestamps: true
});

productSchema.statics.getByStatus = function (status) {
  return this.find({ status: status }).sort({ createdAt: -1 });
};

productSchema.statics.getStats = function () {
  return this.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);
};

module.exports = mongoose.model('Product', productSchema);
