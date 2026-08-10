import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User', // User or Admin who initiated the action
      required: true,
    },
    action: {
      type: String,
      required: true, // e.g., "USER_SUSPENDED", "LOAN_APPROVED", "LIMIT_CHANGED"
    },
    targetEntity: {
      type: String, // e.g., "Account", "User", "Loan"
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    ipAddress: {
      type: String,
    },
    details: {
      type: mongoose.Schema.Types.Mixed, // Contextual JSON payload
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Immutable log
  }
);

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;