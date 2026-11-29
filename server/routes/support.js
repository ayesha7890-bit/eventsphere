const express = require('express');
const mongoose = require('mongoose');
const SupportTicket = require('../models/SupportTicket');
const { protect, allowRoles } = require('../middleware/auth');

const router = express.Router();

const uid = (req) => String(req.user.id || req.user._id);

// 1. Exhibitor naya support request (ticket) banaye
router.post('/', protect, allowRoles('exhibitor'), async (req, res) => {
  try {
    const subject = String(req.body.subject || '').trim();
    const message = String(req.body.message || '').trim();
    if (!subject || !message) {
      return res.status(400).json({ message: 'Subject and message are required' });
    }
    if (subject.length > 120 || message.length > 2000) {
      return res.status(400).json({ message: 'Subject or message is too long' });
    }

    const ticket = await SupportTicket.create({
      user: uid(req),
      subject,
      messages: [{ from: 'user', text: message }]
    });
    res.status(201).json(ticket);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// 2. Exhibitor apne saare tickets dekhe
router.get('/my', protect, allowRoles('exhibitor'), async (req, res) => {
  try {
    const list = await SupportTicket.find({ user: uid(req) }).sort({ updatedAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// 3. Admin saare tickets dekhe
router.get('/', protect, allowRoles('admin'), async (req, res) => {
  try {
    const filter = {};
    if (['open', 'closed'].includes(req.query.status)) filter.status = req.query.status;
    const list = await SupportTicket.find(filter)
      .populate('user', 'name email')
      .sort({ updatedAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// 4. Reply: exhibitor sirf apne ticket par, admin kisi bhi ticket par
router.post('/:id/reply', protect, allowRoles('exhibitor', 'admin'), async (req, res) => {
  try {
    const text = String(req.body.text || '').trim();
    if (!text) return res.status(400).json({ message: 'Reply cannot be empty' });
    if (text.length > 2000) return res.status(400).json({ message: 'Reply is too long' });
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Request not found' });
    }

    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: 'Request not found' });

    let from = 'admin';
    if (req.user.role === 'exhibitor') {
      // OWNERSHIP CHECK
      if (String(ticket.user) !== uid(req)) {
        return res.status(403).json({ message: 'You can only reply to your own requests' });
      }
      if (ticket.status === 'closed') {
        return res.status(400).json({ message: 'This request is closed' });
      }
      from = 'user';
    }

    ticket.messages.push({ from, text });
    await ticket.save();
    res.json(ticket);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// 5. Admin ticket band / dobara open kare
router.patch('/:id/status', protect, allowRoles('admin'), async (req, res) => {
  try {
    const { status } = req.body;
    if (!['open', 'closed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Request not found' });
    }
    const ticket = await SupportTicket.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!ticket) return res.status(404).json({ message: 'Request not found' });
    res.json(ticket);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;