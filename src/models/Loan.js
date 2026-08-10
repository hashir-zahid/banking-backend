import mongoose from 'mongoose';

const loanSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amountRequested: {
      type: Number,
      required: true,
      min: [100, 'Minimum loan request is 100'],
    },
    amountApproved: {
      type: Number,
      default: 0,
    },
    interestRate: {
      type: Number, // Percentage (e.g., 5.5 for 5.5%)
      default: 5.0,
    },
    termMonths: {
      type: Number,
      required: true,
    },
    remainingBalance: {
      type: Number,
      default: 0,
    },
    purpose: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'disbursed', 'paid_off'],
      default: 'pending',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User', // Admin reviewer reference
    },
    rejectionReason: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

const Loan = mongoose.model('Loan', loanSchema);

export default Loan;