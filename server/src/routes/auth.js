import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import User from '../models/User.js';
import PasswordResetRequest from '../models/PasswordResetRequest.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post(
  '/register',
  [
    body('name').isString().notEmpty(),
    body('email').isEmail(),
    body('password').isLength({ min: 6 }),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Validation failed', details: errors.array() });
    }
    try {
      const { name, email, password } = req.body;
      const normalizedEmail = email.toLowerCase();
      const existing = await User.findOne({ email: normalizedEmail });
      if (existing) return res.status(409).json({ error: 'Email already in use' });
      const passwordHash = await bcrypt.hash(password, 10);
      const user = await User.create({ name, email: normalizedEmail, passwordHash });
      const token = jwt.sign(
        { id: user.id, role: user.role },
        process.env.JWT_SECRET || 'dev_secret',
        { expiresIn: '7d' }
      );
      return res.status(201).json({ token });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({ error: 'Email already in use' });
      }
      return next(error);
    }
  }
);

router.post(
  '/login',
  [body('email').isEmail(), body('password').isString()],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Validation failed', details: errors.array() });
    }
    try {
      const { email, password } = req.body;
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user) return res.status(401).json({ error: 'Invalid credentials' });
      const ok = await user.comparePassword(password);
      if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
      const token = jwt.sign(
        { id: user.id, role: user.role, mustChangePassword: user.mustChangePassword },
        process.env.JWT_SECRET || 'dev_secret',
        { expiresIn: '7d' }
      );
      return res.json({ token, requiresPasswordChange: user.mustChangePassword });
    } catch (error) {
      return next(error);
    }
  }
);

router.get('/me', requireAuth(), async (req, res) => {
  const me = await User.findById(req.user.id).select('-passwordHash');
  res.json({ user: me });
});

router.post(
  '/request-reset',
  [body('email').isEmail()],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Validation failed', details: errors.array() });
    }
    try {
      const email = req.body.email.toLowerCase();
      const user = await User.findOne({ email });
      if (!user) {
        return res.status(200).json({ message: 'If the account exists, a reset request has been logged.' });
      }
      const existing = await PasswordResetRequest.findOne({ userId: user._id, status: 'pending' });
      if (existing) {
        return res.status(200).json({ message: 'A reset request is already pending.' });
      }
      const request = await PasswordResetRequest.create({ userId: user._id, email: user.email });
      return res.status(201).json({ message: 'Reset request submitted.', requestId: request.id });
    } catch (error) {
      return next(error);
    }
  }
);

router.get('/reset-requests', requireAuth(['admin']), async (req, res) => {
  const requests = await PasswordResetRequest.find()
    .sort({ createdAt: -1 })
    .populate('userId', 'name email role')
    .populate('adminId', 'name email');
  res.json({ requests });
});

router.post(
  '/reset-requests/:id/complete',
  requireAuth(['admin']),
  [body('password').isLength({ min: 6 }), body('notes').optional().isString()],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Validation failed', details: errors.array() });
    }
    try {
      const request = await PasswordResetRequest.findById(req.params.id);
      if (!request) return res.status(404).json({ error: 'Reset request not found' });
      if (request.status !== 'pending') return res.status(400).json({ error: 'Request already resolved' });
      const user = await User.findById(request.userId);
      if (!user) return res.status(404).json({ error: 'User not found' });

      const passwordHash = await bcrypt.hash(req.body.password, 10);
      user.passwordHash = passwordHash;
      user.mustChangePassword = true;
      await user.save();

      request.status = 'completed';
      request.resolvedAt = new Date();
      request.adminId = req.user.id;
      if (req.body.notes) request.notes = req.body.notes;
      await request.save();

      return res.json({ message: 'Password reset. Communicate the new password to the user.' });
    } catch (error) {
      return next(error);
    }
  }
);

router.post(
  '/reset-requests/:id/deny',
  requireAuth(['admin']),
  [body('notes').optional().isString()],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Validation failed', details: errors.array() });
    }
    try {
      const request = await PasswordResetRequest.findById(req.params.id);
      if (!request) return res.status(404).json({ error: 'Reset request not found' });
      if (request.status !== 'pending') return res.status(400).json({ error: 'Request already resolved' });

      request.status = 'denied';
      request.resolvedAt = new Date();
      request.adminId = req.user.id;
      if (req.body.notes) request.notes = req.body.notes;
      await request.save();

      return res.json({ message: 'Reset request denied.' });
    } catch (error) {
      return next(error);
    }
  }
);

router.post(
  '/change-password',
  requireAuth(),
  [
    body('currentPassword').isString().isLength({ min: 6 }),
    body('newPassword').isString().isLength({ min: 6 }),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Validation failed', details: errors.array() });
    }
    try {
      const user = await User.findById(req.user.id);
      if (!user) return res.status(404).json({ error: 'User not found' });

      const ok = await user.comparePassword(req.body.currentPassword);
      if (!ok) return res.status(400).json({ error: 'Current password is incorrect' });

      user.passwordHash = await bcrypt.hash(req.body.newPassword, 10);
      user.mustChangePassword = false;
      await user.save();

      return res.json({ message: 'Password updated successfully.' });
    } catch (error) {
      return next(error);
    }
  }
);

export default router;


