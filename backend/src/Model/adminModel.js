const mongoose = require('mongoose');

const adminUserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  passwordHash: {
    type: String,
    required: true
  },
  // Logins issued before this are no longer accepted (set when the password changes)
  passwordChangedAt: {
    type: Date
  }
}, { timestamps: true });

module.exports = mongoose.model('AdminUser', adminUserSchema);