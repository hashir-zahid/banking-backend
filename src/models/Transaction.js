import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    referenceId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    senderAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Account',
      index: true,
    },
    receiverAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Account',
      index: true,
    },
    type: {
      type: String,
      enum: ['deposit', 'withdrawal', 'transfer', 'bill_payment', 'loan_disbursement'],
      required: true,
    },
    amount: {
      type: Number,
      required: [true, 'Transaction amount is required'],
      min: [0.01, 'Transaction amount must be greater than zero'],
    },
    fee: {
      type: Number,
      default: 0.0,
    },
    currency: {
      type: String,
      default: 'PKR',
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'flagged', 'rejected'],
      default: 'completed',
      index: true,
    },
    description: {
      type: String,
      trim: true,
    },
    // --- Fraud & Security Tracking ---
    isSuspicious: {
      type: Boolean,
      default: false,
    },
    flagReason: {
      type: String,
    },
    otpVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for optimizing user statement & history queries
transactionSchema.index({ senderAccount: 1, createdAt: -1 });
transactionSchema.index({ receiverAccount: 1, createdAt: -1 });

const Transaction = mongoose.model('Transaction', transactionSchema);

export default Transaction;