const express = require('express');
const Notification = require('../models/Notification');
const AttendeeRegistration = require('../models/AttendeeRegistration');
const Session = require('../models/Session');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

const REMINDER_HOURS = 48;

// Attendee ke bookmark kiye wo sessions jo agle 48 ghante mein shuru hote hain
async function reminderItems(userId) {
  const now = new Date();
  const soon = new Date(now.getTime() + REMINDER_HOURS * 60 * 60 * 1000);
  const regs = await AttendeeRegistration.find({ user: userId })
    .select('expo bookmarkedSessions')
    .populate('expo', 'title');

  const items = [];
  for (const reg of regs) {
    if (!reg.expo || reg.bookmarkedSessions.length === 0) continue;
    const sessions = await Session.find({
      expo: reg.expo._id,
      title: { $in: reg.bookmarkedSessions },
      startTime: { $gte: now, $lte: soon }
    }).sort({ startTime: 1 });

    sessions.forEach((s) => {
      items.push({
        _id: 'reminder-' + s._id,
        type: 'reminder',
        title: 'Starting soon: ' + s.title,
        body: reg.expo.title + ', ' + s.room,
        at: s.startTime,
        link: '/expos/' + reg.expo._id,
        read: false,
        createdAt: s.startTime
      });
    });
  }
  return items;
}

// Meri notifications + (attendee ke liye) session reminders
router.get('/', async (req, res) => {
  try {
    const stored = await Notification.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(50);
    const reminders = req.user.role === 'attendee' ? await reminderItems(req.user.id) : [];
    const unread = stored.filter((n) => !n.read).length + reminders.length;
    res.json({ items: [...reminders, ...stored], unread });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Navbar ke badge ke liye halka sa count
router.get('/unread-count', async (req, res) => {
  try {
    let unread = await Notification.countDocuments({ user: req.user.id, read: false });
    if (req.user.role === 'attendee') unread += (await reminderItems(req.user.id)).length;
    res.json({ unread });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.patch('/read-all', async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user.id, read: false }, { read: true });
    res.json({ message: 'All marked as read' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
