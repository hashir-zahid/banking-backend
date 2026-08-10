import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  openAccount,
  getMyAccounts,
  getAccountDetails,
  addBeneficiary,
  getBeneficiaries,
  toggleCardBlockStatus,
  applyForLoan,
  getMyLoans,
} from '../controllers/accountController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validateMiddleware.js';

const router = Router();

router.use(protect, authorize('customer', 'admin'));

// --- Account Management ---
router.post(
  '/open',
  [
    body('accountType')
      .isIn(['savings', 'current'])
      .withMessage("Account type must be 'savings' or 'current'"),
    body('initialDeposit')
      .isFloat({ min: 1000 })
      .withMessage('Initial deposit must be at least PKR 1,000'),
  ],
  validate,
  openAccount
);

router.get('/my-accounts', getMyAccounts);

router.get(
  '/:accountNumber',
  [param('accountNumber').notEmpty().withMessage('Account number is required')],
  validate,
  getAccountDetails
);

// --- Beneficiaries ---
router.post(
  '/beneficiaries',
  [
    body('name').notEmpty().withMessage('Beneficiary name is required'),
    body('accountNumber').notEmpty().withMessage('Target account number is required'),
  ],
  validate,
  addBeneficiary
);

router.get('/beneficiaries/all', getBeneficiaries);

// --- Card Operations ---
router.patch(
  '/cards/:cardId/toggle-block',
  [param('cardId').isMongoId().withMessage('Invalid card ID format')],
  validate,
  toggleCardBlockStatus
);

// --- Loans ---
router.post(
  '/loans/apply',
  [
    body('amountRequested')
      .isFloat({ min: 10000 })
      .withMessage('Minimum loan application is PKR 10,000'),
    body('termMonths')
      .isInt({ min: 3, max: 60 })
      .withMessage('Loan duration must be between 3 and 60 months'),
    body('purpose').notEmpty().withMessage('Loan purpose is required'),
  ],
  validate,
  applyForLoan
);

router.get('/loans/my-loans', getMyLoans);

export default router;