import { Router } from 'express';
import { param, body } from 'express-validator';
import {
  getAllCustomers,
  approveUserStatus,
  suspendUserStatus,
  getAllAccounts,
  approveAccountStatus,
  getAllTransactions,
  reviewSuspiciousTransaction,
  getAllLoanApplications,
  processLoanApplication,
  getSystemAnalytics,
  getAuditLogs,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validateMiddleware.js';

const router = Router();

// Strictly restricted to users with 'admin' role
router.use(protect, authorize('admin'));

// --- Customer Administration ---
router.get('/customers', getAllCustomers);

router.patch(
  '/customers/:userId/approve',
  [param('userId').isMongoId().withMessage('Invalid User ID')],
  validate,
  approveUserStatus
);

router.patch(
  '/customers/:userId/suspend',
  [param('userId').isMongoId().withMessage('Invalid User ID')],
  validate,
  suspendUserStatus
);

// --- Bank Account Administration ---
router.get('/accounts', getAllAccounts);

router.patch(
  '/accounts/:accountId/approve',
  [param('accountId').isMongoId().withMessage('Invalid Account ID')],
  validate,
  approveAccountStatus
);

// --- Transaction & Fraud Monitoring ---
router.get('/transactions', getAllTransactions);

router.patch(
  '/transactions/:transactionId/review',
  [
    param('transactionId').isMongoId().withMessage('Invalid Transaction ID'),
    body('action').isIn(['approve', 'reject']).withMessage("Action must be 'approve' or 'reject'"),
  ],
  validate,
  reviewSuspiciousTransaction
);

// --- Loan Approval Engine ---
router.get('/loans', getAllLoanApplications);

router.patch(
  '/loans/:loanId/process',
  [
    param('loanId').isMongoId().withMessage('Invalid Loan ID'),
    body('status').isIn(['approved', 'rejected']).withMessage("Status must be 'approved' or 'rejected'"),
    body('rejectionReason').optional().isString(),
  ],
  validate,
  processLoanApplication
);

// --- Analytics & Forensics ---
router.get('/analytics/overview', getSystemAnalytics);
router.get('/audit-logs', getAuditLogs);

export default router;