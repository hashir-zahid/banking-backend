import mongoose from 'mongoose';

const beneficiarySchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Beneficiary nickname/name is required'],
      trim: true,
    },
    accountNumber: {
      type: String,
      required: [true, 'Target account number is required'],
      trim: true,
    },
    bankName: {
      type: String,
      default: 'Internal Bank App',
    },
  },
  {
    timestamps: true,
  }
);

beneficiarySchema.index({ owner: 1, accountNumber: 1 }, { unique: true });

const Beneficiary = mongoose.model('Beneficiary', beneficiarySchema);

export default Beneficiary;