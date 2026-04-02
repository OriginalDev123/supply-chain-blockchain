const mongoose = require('mongoose');

const participantSchema = new mongoose.Schema({
  walletAddress: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    default: ''
  },
  phone: {
    type: String,
    default: ''
  },
  location: {
    type: String,
    default: ''
  },
  role: {
    type: String,
    enum: ['PRODUCER', 'INTERMEDIARY', 'RETAILER', 'END_USER', 'ADMIN'],
    default: 'PRODUCER'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  registeredAtChain: {
    type: Date
  },
  totalProductsHandled: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

participantSchema.statics.getByRole = function (role) {
  return this.find({ role: role, isActive: true });
};

participantSchema.statics.findByWallet = function (address) {
  return this.findOne({ walletAddress: address.toLowerCase() });
};

module.exports = mongoose.model('Participant', participantSchema);
