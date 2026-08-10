import Account from '../models/Account.js';
import Beneficiary from '../models/Beneficiary.js';
import Card from '../models/Card.js';
import Loan from '../models/Loan.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';

// Helper: Generate unique 12-digit bank account number
const generateAccountNumber = () => {
  return 'PKR' + Math.floor(1000000000 + Math.random() * 9000000000).toString();
};

// 1. Open New Bank Account (Savings/Current)
export const openAccount = asyncHandler(async (req, res) => {
  const { accountType, initialDeposit } = req.body;

  const existingAccount = await Account.findOne({
    user: req.user._id,
    accountType,
  });

  if (existingAccount) {
    throw new ApiError(400, `You already own a ${accountType} account.`);
  }

  let accountNumber;
  let isUnique = false;

  while (!isUnique) {
    accountNumber = generateAccountNumber();
    const match = await Account.findOne({ accountNumber });
    if (!match) isUnique = true;
  }

  const newAccount = await Account.create({
    user: req.user._id,
    accountNumber,
    accountType,
    balance: Number(initialDeposit),
    status: 'active',
  });

  // Automatically issue a virtual debit card for the account
  const expiryDate = `${new Date().getMonth() + 1}/${new Date().getFullYear() + 4}`;
  await Card.create({
    user: req.user._id,
    account: newAccount._id,
    cardNumber: '4242' + Math.floor(100000000000 + Math.random() * 900000000000).toString(),
    cvv: Math.floor(100 + Math.random() * 900).toString(),
    expiryDate,
    cardType: 'debit',
    status: 'active',
  });

  return res.status(201).json(
    new ApiResponse(201, newAccount, 'Bank account opened successfully in PKR')
  );
});

// 2. Get All Accounts Belonging to Logged-in User
export const getMyAccounts = asyncHandler(async (req, res) => {
  const accounts = await Account.find({ user: req.user._id });
  return res.status(200).json(
    new ApiResponse(200, accounts, 'Accounts fetched successfully')
  );
});

// 3. Get Single Account Details
export const getAccountDetails = asyncHandler(async (req, res) => {
  const { accountNumber } = req.params;

  const account = await Account.findOne({ accountNumber }).populate(
    'user',
    'firstName lastName email phoneNumber'
  );

  if (!account) {
    throw new ApiError(404, 'Bank account not found');
  }

  // Ensure customer can only view their own account unless Admin
  if (req.user.role !== 'admin' && account.user._id.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Unauthorized access to account details');
  }

  const cards = await Card.find({ account: account._id });

  return res.status(200).json(
    new ApiResponse(200, { account, cards }, 'Account details retrieved')
  );
});

// 4. Add Beneficiary
export const addBeneficiary = asyncHandler(async (req, res) => {
  const { name, accountNumber } = req.body;

  const targetAccount = await Account.findOne({ accountNumber });
  if (!targetAccount) {
    throw new ApiError(404, 'Target recipient account number does not exist');
  }

  const existingBeneficiary = await Beneficiary.findOne({
    owner: req.user._id,
    accountNumber,
  });

  if (existingBeneficiary) {
    throw new ApiError(400, 'This account is already added to your beneficiaries');
  }

  const beneficiary = await Beneficiary.create({
    owner: req.user._id,
    name,
    accountNumber,
  });

  return res.status(201).json(
    new ApiResponse(201, beneficiary, 'Beneficiary added successfully')
  );
});

// 5. Get Saved Beneficiaries
export const getBeneficiaries = asyncHandler(async (req, res) => {
  const beneficiaries = await Beneficiary.find({ owner: req.user._id });
  return res.status(200).json(
    new ApiResponse(200, beneficiaries, 'Beneficiaries retrieved successfully')
  );
});

// 6. Block / Unblock Debit Card
export const toggleCardBlockStatus = asyncHandler(async (req, res) => {
  const { cardId } = req.params;

  const card = await Card.findById(cardId);
  if (!card) {
    throw new ApiError(404, 'Card not found');
  }

  if (req.user.role !== 'admin' && card.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Unauthorized card modification');
  }

  card.status = card.status === 'active' ? 'blocked' : 'active';
  await card.save();

  return res.status(200).json(
    new ApiResponse(200, card, `Card successfully ${card.status}`)
  );
});

// 7. Apply for Loan
export const applyForLoan = asyncHandler(async (req, res) => {
  const { amountRequested, termMonths, purpose } = req.body;

  const existingPendingLoan = await Loan.findOne({
    user: req.user._id,
    status: 'pending',
  });

  if (existingPendingLoan) {
    throw new ApiError(400, 'You already have an active loan application under review');
  }

  const loan = await Loan.create({
    user: req.user._id,
    amountRequested,
    termMonths,
    purpose,
    status: 'pending',
  });

  return res.status(201).json(
    new ApiResponse(201, loan, 'Loan application submitted for admin review')
  );
});

// 8. Get Customer Loans
export const getMyLoans = asyncHandler(async (req, res) => {
  const loans = await Loan.find({ user: req.user._id });
  return res.status(200).json(
    new ApiResponse(200, loans, 'Loans fetched successfully')
  );
});