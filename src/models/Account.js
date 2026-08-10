import mongoose from 'mongoose';

const accountSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    accountNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    accountType: {
      type: String,
      enum: ['savings', 'current'],
      required: true,
    },
    balance: {
      type: Number,
      required: true,
      default: 0.0,
      min: [0, 'Account balance cannot be negative'],
    },
    currency: {
      type: String,
      default: 'PKR',
      uppercase: true,
    },
    status: {
      type: String,
      enum: ['pending', 'active', 'frozen', 'closed'],
      default: 'pending',
    },
    dailyTransferLimit: {
      type: Number,
      default: 5000.0,
    },
    dailyTransferredAmount: {
      type: Number,
      default: 0.0,
    },
    lastLimitReset: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate account types per user (e.g. max 1 Savings and 1 Current per user)
accountSchema.index({ user: 1, accountType: 1 }, { unique: true });

const Account = mongoose.model('Account', accountSchema);

export default Account;