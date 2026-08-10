// backend/src/controllers/adminController.js

import User from '../models/User.js';
import Account from '../models/Account.js';
import Transaction from '../models/Transaction.js';
import Loan from '../models/Loan.js';
import AuditLog from '../models/AuditLog.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';

// Helper: Write System Audit Log
const createAuditLog = async (actorId, action, targetEntity, targetId, details) => {
  await AuditLog.create({
    actor: actorId,
    action,
    targetEntity,
    targetId,
    details,
  });
};

// 1. Get All Customers
export const getAllCustomers = asyncHandler(async (req, res) => {
  const users = await User.find({ role: 'customer' }).select('-password');
  return res.status(200).json(new ApiResponse(200, users, 'Customers fetched successfully'));
});

// 2. Approve User Status
export const approveUserStatus = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');

  user.status = 'active';
  await user.save();

  await createAuditLog(req.user._id, 'USER_APPROVED', 'User', user._id, { email: user.email });

  return res.status(200).json(new ApiResponse(200, user, 'User approved successfully'));
});

// 3. Suspend User
export const suspendUserStatus = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');

  user.status = 'suspended';
  await user.save();

  await createAuditLog(req.user._id, 'USER_SUSPENDED', 'User', user._id, { email: user.email });

  return res.status(200).json(new ApiResponse(200, user, 'User suspended successfully'));
});

// 4. Get All Accounts
export const getAllAccounts = asyncHandler(async (req, res) => {
  const accounts = await Account.find().populate('user', 'firstName lastName email');
  return res.status(200).json(new ApiResponse(200, accounts, 'All bank accounts retrieved'));
});

// 5. Approve Pending Bank Account
export const approveAccountStatus = asyncHandler(async (req, res) => {
  const { accountId } = req.params;

  const account = await Account.findById(accountId);
  if (!account) throw new ApiError(404, 'Bank account not found');

  account.status = 'active';
  await account.save();

  await createAuditLog(req.user._id, 'ACCOUNT_APPROVED', 'Account', account._id, {
    accountNumber: account.accountNumber,
  });

  return res.status(200).json(new ApiResponse(200, account, 'Account approved'));
});

// 6. Get All Transactions
export const getAllTransactions = asyncHandler(async (req, res) => {
  const transactions = await Transaction.find()
    .sort({ createdAt: -1 })
    .populate('senderAccount receiverAccount');
  return res.status(200).json(new ApiResponse(200, transactions, 'All system transactions retrieved'));
});

// 7. Review Flagged Suspicious Transaction
export const reviewSuspiciousTransaction = asyncHandler(async (req, res) => {
  const { transactionId } = req.params;
  const { action } = req.body;

  const transaction = await Transaction.findById(transactionId);
  if (!transaction) throw new ApiError(404, 'Transaction record not found');

  if (transaction.status !== 'flagged') {
    throw new ApiError(400, 'This transaction is not in a flagged status');
  }

  if (action === 'approve') {
    const sender = await Account.findById(transaction.senderAccount);
    const receiver = await Account.findById(transaction.receiverAccount);

    if (sender.balance < transaction.amount) {
      transaction.status = 'failed';
      await transaction.save();
      throw new ApiError(400, 'Sender no longer has sufficient PKR balance');
    }

    sender.balance -= transaction.amount;
    receiver.balance += transaction.amount;

    await sender.save();
    await receiver.save();

    transaction.status = 'completed';
    transaction.isSuspicious = false;
  } else {
    transaction.status = 'rejected';
  }

  await transaction.save();

  await createAuditLog(req.user._id, `TRANSACTION_${action.toUpperCase()}`, 'Transaction', transaction._id, {
    amount: transaction.amount,
  });

  return res.status(200).json(new ApiResponse(200, transaction, `Flagged transaction ${action}d successfully`));
});

// 8. Get All Loan Applications
export const getAllLoanApplications = asyncHandler(async (req, res) => {
  const loans = await Loan.find().populate('user', 'firstName lastName email phoneNumber');
  return res.status(200).json(new ApiResponse(200, loans, 'Loans retrieved successfully'));
});

// 9. Process Loan (Approve/Reject)
export const processLoanApplication = asyncHandler(async (req, res) => {
  const { loanId } = req.params;
  const { status, rejectionReason } = req.body;

  const loan = await Loan.findById(loanId);
  if (!loan) throw new ApiError(404, 'Loan record not found');

  loan.status = status;
  loan.reviewedBy = req.user._id;

  if (status === 'approved') {
    loan.amountApproved = loan.amountRequested;
    loan.remainingBalance = loan.amountRequested + loan.amountRequested * (loan.interestRate / 100);

    const userAccount = await Account.findOne({ user: loan.user, status: 'active' });
    if (userAccount) {
      userAccount.balance += loan.amountRequested;
      await userAccount.save();

      await Transaction.create({
        referenceId: 'LOAN-' + Date.now(),
        receiverAccount: userAccount._id,
        type: 'loan_disbursement',
        amount: loan.amountRequested,
        description: `Loan disbursement credited to account`,
        status: 'completed',
      });
    }
  } else if (status === 'rejected') {
    loan.rejectionReason = rejectionReason || 'Loan request criteria not met';
  }

  await loan.save();

  await createAuditLog(req.user._id, `LOAN_${status.toUpperCase()}`, 'Loan', loan._id, {
    amount: loan.amountRequested,
  });

  return res.status(200).json(new ApiResponse(200, loan, `Loan application ${status}`));
});

// 10. Get System Metrics Dashboard
export const getSystemAnalytics = asyncHandler(async (req, res) => {
  const totalCustomers = await User.countDocuments({ role: 'customer' });
  const totalAccounts = await Account.countDocuments();
  const totalLoans = await Loan.countDocuments();

  const totalSystemBalance = await Account.aggregate([
    { $group: { _id: null, total: { $sum: '$balance' } } },
  ]);

  const totalTransferred = await Transaction.aggregate([
    { $match: { status: 'completed', type: 'transfer' } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        totalCustomers,
        totalAccounts,
        totalLoans,
        totalSystemLiquidityPKR: totalSystemBalance[0]?.total || 0,
        totalVolumeTransferredPKR: totalTransferred[0]?.total || 0,
      },
      'Analytics fetched successfully'
    )
  );
});

// 11. View Audit Logs
export const getAuditLogs = asyncHandler(async (req, res) => {
  const logs = await AuditLog.find().sort({ createdAt: -1 }).populate('actor', 'firstName lastName email');
  return res.status(200).json(new ApiResponse(200, logs, 'System audit logs fetched'));
});