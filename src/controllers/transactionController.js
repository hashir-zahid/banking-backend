import mongoose from 'mongoose';
import Account from '../models/Account.js';
import Transaction from '../models/Transaction.js';
import Bill from '../models/Bill.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';

// Helper: Generate unique reference string
const generateTxRef = () => {
  return 'TXN-PKR-' + Date.now() + '-' + Math.floor(1000 + Math.random() * 9000);
};

// 1. Simulate Cash Deposit
export const depositMoney = asyncHandler(async (req, res) => {
  const { accountNumber, amount } = req.body;

  const account = await Account.findOne({ accountNumber });
  if (!account) throw new ApiError(404, 'Account not found');

  if (account.status !== 'active') {
    throw new ApiError(400, 'Cannot deposit money into an inactive or frozen account');
  }

  account.balance += Number(amount);
  await account.save();

  const transaction = await Transaction.create({
    referenceId: generateTxRef(),
    receiverAccount: account._id,
    type: 'deposit',
    amount: Number(amount),
    description: `Simulated Cash Deposit of PKR ${amount}`,
    status: 'completed',
  });

  return res.status(200).json(
    new ApiResponse(200, { account, transaction }, 'Deposit successful')
  );
});

// 2. Simulate Cash Withdrawal
export const withdrawMoney = asyncHandler(async (req, res) => {
  const { accountNumber, amount } = req.body;

  const account = await Account.findOne({ accountNumber });
  if (!account) throw new ApiError(404, 'Account not found');

  if (account.status !== 'active') {
    throw new ApiError(400, 'Account is not active');
  }

  if (account.balance < amount) {
    throw new ApiError(400, 'Insufficient PKR balance for withdrawal');
  }

  account.balance -= Number(amount);
  await account.save();

  const transaction = await Transaction.create({
    referenceId: generateTxRef(),
    senderAccount: account._id,
    type: 'withdrawal',
    amount: Number(amount),
    description: `Simulated Cash Withdrawal of PKR ${amount}`,
    status: 'completed',
  });

  return res.status(200).json(
    new ApiResponse(200, { account, transaction }, 'Withdrawal successful')
  );
});

// 3. Inter-Account Money Transfer (ATOMIC ACID SESSION - NO OTP)
export const transferMoney = asyncHandler(async (req, res) => {
  const { senderAccountNumber, receiverAccountNumber, amount, description } = req.body;

  if (senderAccountNumber === receiverAccountNumber) {
    throw new ApiError(400, 'Sender and receiver account numbers cannot be identical');
  }

  const numericAmount = Number(amount);
  if (!numericAmount || numericAmount <= 0) {
    throw new ApiError(400, 'Please enter a valid transfer amount');
  }

  // Fraud Rule: Flag transfers over PKR 500,000 for mandatory admin approval
  const SUSPICIOUS_THRESHOLD = 500000;
  const isSuspicious = numericAmount >= SUSPICIOUS_THRESHOLD;

  // Start MongoDB Transaction Session for ACID transfer safety
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const senderAccount = await Account.findOne({ accountNumber: senderAccountNumber }).session(session);
    const receiverAccount = await Account.findOne({ accountNumber: receiverAccountNumber }).session(session);

    if (!senderAccount) throw new ApiError(404, 'Sender account not found');
    if (!receiverAccount) throw new ApiError(404, 'Receiver account not found');

    if (senderAccount.status !== 'active') throw new ApiError(400, 'Sender account is inactive or frozen');
    if (receiverAccount.status !== 'active') throw new ApiError(400, 'Receiver account is inactive or frozen');

    // Ensure user owns sender account unless Admin
    if (req.user.role !== 'admin' && senderAccount.user.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Unauthorized transfer request from this account');
    }

    if (senderAccount.balance < numericAmount) {
      throw new ApiError(400, 'Insufficient funds in PKR balance');
    }

    // Daily transfer limit check
    if (senderAccount.dailyTransferredAmount + numericAmount > senderAccount.dailyTransferLimit) {
      throw new ApiError(400, `Transfer exceeds daily limit of PKR ${senderAccount.dailyTransferLimit}`);
    }

    let txStatus = 'completed';
    let flagReason = null;

    if (isSuspicious) {
      txStatus = 'flagged';
      flagReason = `High-value transfer exceeding PKR ${SUSPICIOUS_THRESHOLD.toLocaleString()}`;
    } else {
      // Execute Balance Mutex
      senderAccount.balance -= numericAmount;
      senderAccount.dailyTransferredAmount += numericAmount;
      receiverAccount.balance += numericAmount;

      await senderAccount.save({ session });
      await receiverAccount.save({ session });
    }

    const transaction = await Transaction.create(
      [
        {
          referenceId: generateTxRef(),
          senderAccount: senderAccount._id,
          receiverAccount: receiverAccount._id,
          type: 'transfer',
          amount: numericAmount,
          status: txStatus,
          isSuspicious,
          flagReason,
          description: description || `Transfer to ${receiverAccountNumber}`,
        },
      ],
      { session }
    );

    // Commit Transaction Block
    await session.commitTransaction();
    session.endSession();

    const responseMsg = isSuspicious
      ? 'Transfer flagged as high-value and submitted for compliance review'
      : 'Transfer completed successfully';

    return res.status(200).json(new ApiResponse(200, transaction[0], responseMsg));
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
});

// 4. Pay Utility Bill
export const payBill = asyncHandler(async (req, res) => {
  const { accountNumber, billerName, category, billerAccountId, amount } = req.body;

  const account = await Account.findOne({ accountNumber });
  if (!account) throw new ApiError(404, 'Account not found');

  if (account.balance < amount) {
    throw new ApiError(400, 'Insufficient PKR balance to process bill payment');
  }

  account.balance -= Number(amount);
  await account.save();

  const bill = await Bill.create({
    user: req.user._id,
    billerName,
    category,
    billerAccountId,
    amount: Number(amount),
    status: 'paid',
  });

  await Transaction.create({
    referenceId: generateTxRef(),
    senderAccount: account._id,
    type: 'bill_payment',
    amount: Number(amount),
    description: `Paid ${billerName} bill (${billerAccountId})`,
    status: 'completed',
  });

  return res.status(200).json(
    new ApiResponse(200, bill, 'Bill paid successfully in PKR')
  );
});

// 5. Get Transaction History
export const getTransactionHistory = asyncHandler(async (req, res) => {
  const { accountNumber, page = 1, limit = 10 } = req.query;

  const account = await Account.findOne({ accountNumber });
  if (!account) throw new ApiError(404, 'Account not found');

  const skip = (Number(page) - 1) * Number(limit);

  const transactions = await Transaction.find({
    $or: [{ senderAccount: account._id }, { receiverAccount: account._id }],
  })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(limit))
    .populate('senderAccount', 'accountNumber')
    .populate('receiverAccount', 'accountNumber');

  const total = await Transaction.countDocuments({
    $or: [{ senderAccount: account._id }, { receiverAccount: account._id }],
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        transactions,
        page: Number(page),
        pages: Math.ceil(total / limit),
        totalRecords: total,
      },
      'Transaction history retrieved'
    )
  );
});

// 6. Account Statement Summary
export const downloadAccountStatement = asyncHandler(async (req, res) => {
  const { accountNumber, startDate, endDate } = req.query;

  const account = await Account.findOne({ accountNumber });
  if (!account) throw new ApiError(404, 'Account not found');

  const query = {
    $or: [{ senderAccount: account._id }, { receiverAccount: account._id }],
  };

  if (startDate && endDate) {
    query.createdAt = {
      $gte: new Date(startDate),
      $lte: new Date(endDate),
    };
  }

  const statement = await Transaction.find(query).sort({ createdAt: -1 });

  return res.status(200).json(
    new ApiResponse(
      200,
      { accountInfo: account, transactions: statement },
      'Account statement generated'
    )
  );
});