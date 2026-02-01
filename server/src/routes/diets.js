import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import DietPlan from '../models/DietPlan.js';

const router = Router();

router.get('/', requireAuth(), async (req, res) => {
  const filter = {};
  if (req.user.role === 'user') {
    filter.userId = req.user.id;
  } else if (req.query.userId) {
    filter.userId = req.query.userId;
  }
  const items = await DietPlan.find(filter).sort({ createdAt: -1 });
  res.json({ items });
});

router.post('/', requireAuth(), async (req, res) => {
  const created = await DietPlan.create({ ...req.body, userId: req.user.id });
  res.status(201).json({ item: created });
});

router.put('/:id', requireAuth(), async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.user.role !== 'admin') {
    filter.userId = req.user.id;
  }
  const updated = await DietPlan.findOneAndUpdate(filter, req.body, { new: true });
  res.json({ item: updated });
});

router.delete('/:id', requireAuth(), async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.user.role !== 'admin') {
    filter.userId = req.user.id;
  }
  await DietPlan.findOneAndDelete(filter);
  res.status(204).send();
});

export default router;


