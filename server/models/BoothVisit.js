const mongoose = require('mongoose');

// Ek attendee ne ek exhibitor ke booth se kitni baar interact kiya
const boothVisitSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    registration: { type: mongoose.Schema.Types.ObjectId, ref: 'ExhibitorRegistration', required: true },
    expo: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo', required: true },
    count: { type: Number, default: 1 },
    lastVisitAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

boothVisitSchema.index({ user: 1, registration: 1 }, { unique: true });

module.exports = mongoose.model('BoothVisit', boothVisitSchema);
