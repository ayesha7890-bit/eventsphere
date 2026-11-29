const express = require('express');
const mongoose = require('mongoose');
const Message = require('../models/Message');
const ExhibitorRegistration = require('../models/ExhibitorRegistration');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Token se logged-in user ki id nikalne ka chhota helper
const uid = (req) => String(req.user.id || req.user._id);

// 1. Attendee kisi Exhibitor ko inquiry/message bheje
router.post('/', protect, async (req, res) => {
  try {
    const { exhibitorId, subject, message } = req.body;
    if (!exhibitorId || !subject || !message) {
      return res.status(400).json({ message: 'All fields are required.' });
    }
    if (!mongoose.isValidObjectId(exhibitorId)) {
      return res.status(404).json({ message: 'Exhibitor not found.' });
    }
    if (subject.length > 120 || message.length > 2000) {
      return res.status(400).json({ message: 'Subject or message is too long.' });
    }

    const exApp = await ExhibitorRegistration.findById(exhibitorId);
    if (!exApp) {
      return res.status(404).json({ message: 'Exhibitor not found.' });
    }

    const receiverUserId = exApp.user || exApp.exhibitor || exApp.createdBy;
    if (!receiverUserId) {
      return res.status(400).json({ message: 'Exhibitor user account link not found.' });
    }
    if (String(receiverUserId) === uid(req)) {
      return res.status(400).json({ message: 'You cannot send a message to yourself.' });
    }

    const newMsg = await Message.create({
      sender: uid(req),
      exhibitorApp: exApp._id,
      exhibitorUser: receiverUserId,
      expo: exApp.expo,
      subject,
      message
    });

    res.status(201).json({ message: 'Inquiry sent successfully!', data: newMsg });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// 2. Logged-in user (Attendee ya Exhibitor) apne saare messages dekhe
router.get('/my', protect, async (req, res) => {
  try {
   const query =
  req.user.role === 'exhibitor'
    ? { $or: [{ exhibitorUser: uid(req) }, { sender: uid(req) }] }
    : { sender: uid(req) };
    
    const list = await Message.find(query)
      .populate('sender', 'name email')
      .populate('exhibitorApp', 'companyName category')
      .populate('expo', 'title')
      .sort({ createdAt: -1 });

    res.json(list);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// 3. Sirf wahi exhibitor reply kar sakta hai jise ye inquiry bheji gayi thi
router.post('/:id/reply', protect, async (req, res) => {
  try {
    const { reply } = req.body;
    if (!reply || !reply.trim()) {
      return res.status(400).json({ message: 'Reply khali nahi ho sakta.' });
    }
    if (reply.length > 2000) {
      return res.status(400).json({ message: 'Reply is too long.' });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Message nahi mila.' });
    }

    const msg = await Message.findById(req.params.id);
    if (!msg) return res.status(404).json({ message: 'Message nahi mila.' });

    // OWNERSHIP CHECK: ye message is exhibitor ka hona chahiye
    if (String(msg.exhibitorUser) !== uid(req)) {
      return res.status(403).json({ message: 'You can only reply to your own inquiries.' });
    }

    msg.reply = reply.trim();
    msg.repliedAt = new Date();
    await msg.save();

    res.json({ message: 'Reply sent!', data: msg });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;