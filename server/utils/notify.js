const Notification = require('../models/Notification');
const { push } = require('./realtime');

// Kisi bhi user (ya users ki list) ko notification bhejta hai.
// Agar ye fail ho jaye to asal kaam (approve, booth assign) nahi rukta.
async function notify(userIds, data) {
  const ids = [...new Set([].concat(userIds).filter(Boolean).map(String))];
  if (ids.length === 0) return;
  try {
    await Notification.insertMany(ids.map((user) => ({ user, ...data })));
    push(ids, 'notification', { title: data.title });
  } catch (err) {
    console.log('notify failed:', err.message);
  }
}

module.exports = notify;
