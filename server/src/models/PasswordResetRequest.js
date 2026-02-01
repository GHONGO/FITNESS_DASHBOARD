import mongoose from 'mongoose';

const passwordResetRequestSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    email: { type: String, required: true, lowercase: true },
    status: { type: String, enum: ['pending', 'completed', 'denied'], default: 'pending' },
    requestedAt: { type: Date, default: Date.now },
    resolvedAt: Date,
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    notes: String,
  },
  { timestamps: true }
);

export default mongoose.model('PasswordResetRequest', passwordResetRequestSchema);



