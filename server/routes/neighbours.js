const express = require('express');
const ExhibitorRegistration = require('../models/ExhibitorRegistration');
const { protect, allowRoles } = require('../middleware/auth');

const router = express.Router();
router.use(protect, allowRoles('exhibitor'));

// Booth code se qatar aur number nikalta hai: "B4" -> { row: 'B', num: 4 }
function parseCode(code) {
  const m = /^([A-Za-z]+)\s*-?\s*(\d+)/.exec(code || '');
  return m ? { row: m[1].toUpperCase(), num: parseInt(m[2], 10) } : { row: '#', num: 0 };
}

const ORDER = { 'next-door': 0, 'same-row': 1, other: 2 };

// Mere har approved expo ke liye: mera booth + usi expo ke baaqi exhibitors (neighbours pehle)
router.get('/', async (req, res) => {
  try {
    const myId = String(req.user.id || req.user._id);

    const mine = await ExhibitorRegistration.find({
      user: myId,
      status: 'approved',
      assignedBooth: { $ne: null }
    })
      .populate('assignedBooth', 'code')
      .populate('expo', 'title');

    const groups = [];
    for (const reg of mine) {
      if (!reg.assignedBooth || !reg.expo) continue;
      const me = parseCode(reg.assignedBooth.code);

      const others = await ExhibitorRegistration.find({
        expo: reg.expo._id,
        status: 'approved',
        assignedBooth: { $ne: null },
        _id: { $ne: reg._id }
      })
        .populate('assignedBooth', 'code')
        .select('companyName category contactPerson contactEmail contactPhone website assignedBooth');

      const neighbours = others
        .filter((o) => o.assignedBooth)
        .map((o) => {
          const p = parseCode(o.assignedBooth.code);
          let relation = 'other';
          if (p.row === me.row && Math.abs(p.num - me.num) === 1) relation = 'next-door';
          else if (p.row === me.row) relation = 'same-row';
          return {
            id: o._id,
            companyName: o.companyName,
            category: o.category,
            booth: o.assignedBooth.code,
            relation,
            contactPerson: o.contactPerson,
            contactEmail: o.contactEmail,
            contactPhone: o.contactPhone,
            website: o.website
          };
        })
        .sort(
          (a, b) =>
            ORDER[a.relation] - ORDER[b.relation] ||
            a.booth.localeCompare(b.booth, undefined, { numeric: true })
        );

      groups.push({
        expo: { id: reg.expo._id, title: reg.expo.title },
        myBooth: reg.assignedBooth.code,
        neighbours
      });
    }

    res.json(groups);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;