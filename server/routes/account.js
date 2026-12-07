const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/user');
const AttendeeRegistration = require('../models/AttendeeRegistration');
const ExhibitorRegistration = require('../models/ExhibitorRegistration');
const ExhibitorProfile = require('../models/ExhibitorProfile');
const Notification = require('../models/Notification');
const BoothVisit = require('../models/BoothVisit');
const SupportTicket = require('../models/SupportTicket');
const Message = require('../models/Message');
const Booth = require('../models/Booth');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect); // har logged in user apna account dekh aur badal sakta hai

function publicUser(u) {
  return { id: u._id, name: u.name, email: u.email, role: u.role, phone: u.phone || '', avatar: u.avatar || '' };
}

router.get('/me', async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(publicUser(user));
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Naam, phone aur profile picture badalna. Email aur role yahan se nahi badalte.
router.put('/me', async (req, res) => {
  try {
    const { name, phone, avatar } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (name !== undefined) {
      const clean = String(name).trim();
      if (!clean || clean.length > 80) {
        return res.status(400).json({ message: 'Name is required (up to 80 characters)' });
      }
      user.name = clean;
    }
    if (phone !== undefined) user.phone = String(phone).trim().slice(0, 30);
    if (avatar !== undefined) {
      // Sirf hamare apne upload ki hui tasveer (server ya Cloudinary) ya khali (hata do)
      const own = String(avatar).startsWith('/uploads/') || String(avatar).startsWith('https://res.cloudinary.com/');
      if (avatar !== '' && !own) {
        return res.status(400).json({ message: 'Please upload the picture using the upload button' });
      }
      user.avatar = avatar;
    }
    await user.save();
    res.json(publicUser(user));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Data privacy: the user can download everything we hold about them
router.get('/export', async (req, res) => {
  try {
    const id = req.user.id;
    const user = await User.findById(id).select('-password -resetToken -resetTokenExpire');
    if (!user) return res.status(404).json({ message: 'User not found' });
    const [attendee, exhibitor, profile, notifications, tickets, messages] = await Promise.all([
      AttendeeRegistration.find({ user: id }).lean(),
      ExhibitorRegistration.find({ user: id }).lean(),
      ExhibitorProfile.findOne({ user: id }).lean(),
      Notification.find({ user: id }).lean(),
      SupportTicket.find({ user: id }).lean(),
      Message.find({ $or: [{ sender: id }, { exhibitorUser: id }] }).lean()
    ]);
    res.set('Content-Disposition', 'attachment; filename="eventsphere-my-data.json"');
    res.json({ exportedAt: new Date().toISOString(), account: user, attendeeRegistrations: attendee, exhibitorApplications: exhibitor, exhibitorProfile: profile, notifications, supportTickets: tickets, messages });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Data privacy: delete my account and the data linked to it. Needs the password.
router.delete('/me', async (req, res) => {
  try {
    const id = req.user.id;
    if (req.user.role === 'admin') {
      return res.status(403).json({ message: 'The admin account cannot be deleted here' });
    }
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const ok = await bcrypt.compare(String(req.body.password || ''), user.password);
    if (!ok) return res.status(400).json({ message: 'Password is not correct' });

    const regs = await ExhibitorRegistration.find({ user: id }).select('_id');
    const regIds = regs.map((r) => r._id);
    await Booth.updateMany({ assignedTo: { $in: regIds } }, { assignedTo: null }); // free their booths
    await Promise.all([
      ExhibitorRegistration.deleteMany({ user: id }),
      ExhibitorProfile.deleteMany({ user: id }),
      AttendeeRegistration.deleteMany({ user: id }),
      Notification.deleteMany({ user: id }),
      BoothVisit.deleteMany({ $or: [{ user: id }, { registration: { $in: regIds } }] }),
      SupportTicket.deleteMany({ user: id }),
      Message.deleteMany({ $or: [{ sender: id }, { exhibitorUser: id }] })
    ]);
    await User.deleteOne({ _id: id });
    res.json({ message: 'Your account and data were deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
