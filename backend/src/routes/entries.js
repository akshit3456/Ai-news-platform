const express = require('express');
const { body, query, validationResult } = require('express-validator');
const Entry = require('../models/Entry');
const { auth, requireEditor } = require('../middleware/auth');

const router = express.Router();
const MAX_STARRED = 5;

router.use(auth);

function parseLocalDate(d) {
  if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d)) {
    const [y, m, day] = d.slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, day);
  }
  return new Date(d);
}

function startOfDay(d) {
  const date = parseLocalDate(d);
  date.setHours(0, 0, 0, 0);
  return date;
}

function endOfDay(d) {
  const date = parseLocalDate(d);
  date.setHours(23, 59, 59, 999);
  return date;
}

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

router.get(
  '/',
  query('type').optional().isIn(['news', 'security']),
  query('date').optional().isISO8601(),
  query('from').optional().isISO8601(),
  query('to').optional().isISO8601(),
  query('starred').optional().isIn(['true', 'false']),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const filter = {};
    if (req.query.type) filter.type = req.query.type;
    if (req.query.starred === 'true') filter.starred = true;
    if (req.query.date) {
      filter.date = { $gte: startOfDay(req.query.date), $lte: endOfDay(req.query.date) };
    } else if (req.query.from || req.query.to) {
      filter.date = {};
      if (req.query.from) filter.date.$gte = startOfDay(req.query.from);
      if (req.query.to) filter.date.$lte = endOfDay(req.query.to);
    }

    const entries = await Entry.find(filter)
      .populate('createdBy', 'name email')
      .sort({ date: -1, createdAt: -1 });

    return res.json({ entries });
  }
);

router.get('/important', async (_req, res) => {
  const [news, security] = await Promise.all([
    Entry.find({ type: 'news', starred: true })
      .populate('createdBy', 'name email')
      .sort({ starredAt: -1 })
      .limit(MAX_STARRED),
    Entry.find({ type: 'security', starred: true })
      .populate('createdBy', 'name email')
      .sort({ starredAt: -1 })
      .limit(MAX_STARRED),
  ]);
  return res.json({ news, security });
});

router.get('/calendar', async (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const month = Number(req.query.month);
  if (!month || month < 1 || month > 12) {
    return res.status(400).json({ message: 'month (1-12) is required' });
  }

  const from = new Date(year, month - 1, 1);
  const to = new Date(year, month, 0, 23, 59, 59, 999);

  const entries = await Entry.find({ date: { $gte: from, $lte: to } }).select('type date');

  const days = {};
  for (const entry of entries) {
    const key = toDateKey(entry.date);
    if (!days[key]) days[key] = { news: 0, security: 0 };
    days[key][entry.type] += 1;
  }

  return res.json({ year, month, days });
});

router.post(
  '/',
  requireEditor,
  body('type').isIn(['news', 'security']),
  body('bullets').isArray({ min: 1 }).withMessage('At least one bullet point is required'),
  body('bullets.*').isString().trim().notEmpty(),
  body('date').optional().isISO8601(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const date = req.body.date ? startOfDay(req.body.date) : startOfDay(new Date());
    const texts = req.body.bullets.map((b) => b.trim()).filter(Boolean);

    const docs = texts.map((text) => ({
      type: req.body.type,
      text,
      date,
      createdBy: req.user._id,
    }));

    const created = await Entry.insertMany(docs);
    const entries = await Entry.find({ _id: { $in: created.map((d) => d._id) } })
      .populate('createdBy', 'name email')
      .sort({ createdAt: 1 });

    return res.status(201).json({ entries });
  }
);

router.patch(
  '/:id',
  requireEditor,
  body('text').optional().isString().trim().notEmpty(),
  body('date').optional().isISO8601(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const entry = await Entry.findById(req.params.id);
    if (!entry) return res.status(404).json({ message: 'Entry not found' });

    if (req.body.text) entry.text = req.body.text.trim();
    if (req.body.date) entry.date = startOfDay(req.body.date);

    await entry.save();
    await entry.populate('createdBy', 'name email');
    return res.json({ entry });
  }
);

router.post('/:id/star', requireEditor, async (req, res) => {
  const entry = await Entry.findById(req.params.id);
  if (!entry) return res.status(404).json({ message: 'Entry not found' });

  if (entry.starred) {
    entry.starred = false;
    entry.starredAt = null;
    await entry.save();
    await entry.populate('createdBy', 'name email');
    return res.json({ entry });
  }

  const starredCount = await Entry.countDocuments({ type: entry.type, starred: true });
  if (starredCount >= MAX_STARRED) {
    const oldest = await Entry.findOne({ type: entry.type, starred: true }).sort({
      starredAt: 1,
      createdAt: 1,
    });
    if (oldest) {
      oldest.starred = false;
      oldest.starredAt = null;
      await oldest.save();
    }
  }

  entry.starred = true;
  entry.starredAt = new Date();
  await entry.save();
  await entry.populate('createdBy', 'name email');
  return res.json({ entry });
});

router.delete('/:id', requireEditor, async (req, res) => {
  const entry = await Entry.findById(req.params.id);
  if (!entry) return res.status(404).json({ message: 'Entry not found' });
  await entry.deleteOne();
  return res.json({ message: 'Deleted' });
});

module.exports = router;
