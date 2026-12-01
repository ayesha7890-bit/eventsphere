const express = require('express');
const User = require('../models/user');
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
      // Sirf hamare apne upload ki hui tasveer ya khali (hata do)
      if (avatar !== '' && !String(avatar).startsWith('/uploads/')) {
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

module.exports = router;
