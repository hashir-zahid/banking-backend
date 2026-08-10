import mongoose from 'mongoose';

const billSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    billerName: {
      type: String,
      required: true, // e.g., "Electricity Corp", "City Water"
    },
    category: {
      type: String,
      enum: ['electricity', 'water', 'internet', 'mobile', 'tax'],
      required: true,
    },
    billerAccountId: {
      type: String,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'failed'],
      default: 'paid',
    },
  },
  {
    timestamps: true,
  }
);

const Bill = mongoose.model('Bill', billSchema);

export default Bill;