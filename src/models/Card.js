import mongoose from 'mongoose';

const cardSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    account: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Account',
      required: true,
    },
    cardNumber: {
      type: String,
      required: true,
      unique: true,
    },
    cardType: {
      type: String,
      enum: ['debit', 'credit'],
      default: 'debit',
    },
    cvv: {
      type: String,
      required: true,
    },
    expiryDate: {
      type: String, // Format: MM/YY
      required: true,
    },
    pinHash: {
      type: String,
    },
    status: {
      type: String,
      enum: ['active', 'blocked', 'expired'],
      default: 'active',
    },
  },
  {
    timestamps: true,
  }
);

const Card = mongoose.model('Card', cardSchema);

export default Card;