const express = require('express');
const multer = require('multer');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const rateLimit = require('express-rate-limit');
const { protect } = require('../middleware/auth');
const cloud = require('../utils/cloudinary');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

// Sirf ye types allowed hain. Extension hum khud lagate hain, user ke diye naam par bharosa nahi.
const ALLOWED = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'application/pdf': '.pdf'
};

// With Cloudinary set up the file stays in memory and goes straight to the cloud. Otherwise it is saved in /uploads.
const storage = cloud.enabled() ? multer.memoryStorage() : multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + ALLOWED[file.mimetype])
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024, files: 1 }, // 2 MB
  fileFilter: (req, file, cb) => {
    if (ALLOWED[file.mimetype]) return cb(null, true);
    cb(new Error('Only PNG, JPG, WEBP or PDF files are allowed'));
  }
});

// Har logged in user (profile picture ke liye attendee bhi). Disk bharne se bachne ke liye ghante mein 30 uploads.
const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Upload limit reached. Please try again later.' }
});

// Frontend se field ka naam "file" hona chahiye.
router.post('/', protect, uploadLimiter, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      const message = err.code === 'LIMIT_FILE_SIZE' ? 'File must be 2 MB or smaller' : err.message;
      return res.status(400).json({ message });
    }
    if (!req.file) return res.status(400).json({ message: 'No file received' });
    if (cloud.enabled()) {
      cloud.uploadBuffer(req.file.buffer, req.file.mimetype)
        .then((url) => res.status(201).json({ url, name: req.file.originalname }))
        .catch((e) => {
          console.error('Cloud upload failed:', e.message);
          res.status(502).json({ message: 'Could not store the file. Please try again.' });
        });
      return;
    }
    res.status(201).json({ url: '/uploads/' + req.file.filename, name: req.file.originalname });
  });
});

module.exports = router;
