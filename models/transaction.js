const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  idempotencyKey: { type: String, required: true, unique: true },
  fromUserId: { type: String, required: true },
  toUserId: { type: String, required: true },
  amount: { type: Number, required: true, min: 1 },
  status: { type: String, enum: ['SUCCESS', 'FAILED'], default: 'SUCCESS' }
}, { timestamps: true });

module.exports = mongoose.model('Transaction', transactionSchema);
