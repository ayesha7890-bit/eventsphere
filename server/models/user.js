const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, enum: ['admin', 'exhibitor', 'attendee'], default: 'attendee' },
    phone: String,
    avatar: String,
    consentAt: Date, // when the user accepted the Privacy Policy and Terms
    consentVersion: String,
    resetToken: String,
    resetTokenExpire: Date
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);