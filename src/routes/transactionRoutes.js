import { Router } from 'express';
import { body, query } from 'express-validator';
import {
  depositMoney,
  withdrawMoney,
  transferMoney,
  payBill,
  getTransactionHistory,
  downloadAccountStatement,
} from '../controllers/transactionController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validateMiddleware.js';

const router = Router();

router.use(protect, authorize('customer', 'admin'));

// --- Simulated Deposits & Withdrawals ---
router.post(
  '/deposit',
  [
    body('accountNumber').notEmpty().withMessage('Account number is required'),
    body('amount').isFloat({ min: 100 }).withMessage('Minimum deposit is PKR 100'),
  ],
  validate,
  depositMoney
);

router.post(
  '/withdraw',
  [
    body('accountNumber').notEmpty().withMessage('Account number is required'),
    body('amount').isFloat({ min: 100 }).withMessage('Minimum withdrawal is PKR 100'),
  ],
  validate,
  withdrawMoney
);

// --- Money Transfers (PKR) ---
router.post(
  '/transfer',
  [
    body('senderAccountNumber').notEmpty().withMessage('Sender account number is required'),
    body('receiverAccountNumber').notEmpty().withMessage('Receiver account number is required'),
    body('amount').isFloat({ min: 1 }).withMessage('Minimum transfer amount is PKR 1'),
    body('description').optional().isString(),
  ],
  validate,
  transferMoney
);

// --- Simulated Bill Payments ---
router.post(
  '/pay-bill',
  [
    body('accountNumber').notEmpty().withMessage('Debiting account number is required'),
    body('billerName').notEmpty().withMessage('Biller name is required'),
    body('category')
      .isIn(['electricity', 'water', 'internet', 'mobile', 'tax'])
      .withMessage('Invalid bill category'),
    body('billerAccountId').notEmpty().withMessage('Biller consumer ID is required'),
    body('amount').isFloat({ min: 10 }).withMessage('Invalid bill amount'),
  ],
  validate,
  payBill
);

// --- Statements & History ---
router.get(
  '/history',
  [
    query('accountNumber').notEmpty().withMessage('Account number parameter is required'),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  validate,
  getTransactionHistory
);

router.get(
  '/statement/download',
  [
    query('accountNumber').notEmpty().withMessage('Account number is required'),
    query('startDate').optional().isISO8601().withMessage('Invalid start date format'),
    query('endDate').optional().isISO8601().withMessage('Invalid end date format'),
  ],
  validate,
  downloadAccountStatement
);

export default router;