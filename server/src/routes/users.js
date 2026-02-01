import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import User from '../models/User.js';

const router = Router();

router.get('/profile', requireAuth(), async (req, res) => {
  const user = await User.findById(req.user.id).select('-passwordHash');
  res.json({ user });
});

router.get('/', requireAuth(['admin', 'instructor']), async (req, res) => {
  const users = await User.find().select('-passwordHash').sort({ createdAt: -1 });
  res.json({ users });
});

router.patch('/:id/role', requireAuth(['admin']), async (req, res) => {
  const { role } = req.body;
  const allowed = ['user', 'instructor', 'admin'];
  if (!allowed.includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }
  const updated = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true }
  ).select('-passwordHash');
  res.json({ user: updated });
});

export default router;


