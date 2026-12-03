const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const Admin = require('../Model/adminModel');

dotenv.config();

// Checks the admin's login token. A token issued before the admin last changed
// their password is refused, so changing it signs out every other device.
const authMiddleware = async (req, res, next) => {
  const authHeader = req.header('Authorization');

  if (!authHeader) {
    return res.status(401).json({ message: 'No authorization header, access denied' });
  }

  const token = authHeader.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ message: 'No token provided, authorization denied' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    console.error('JWT verification failed:', err.message);
    return res.status(401).json({ message: 'Invalid token, authorization denied' });
  }

  try {
    const admin = await Admin.findById(decoded.user?.id, 'passwordChangedAt').lean();
    if (!admin) {
      return res.status(401).json({ message: 'This admin account no longer exists' });
    }
    // Tokens record their issue time in whole seconds
    if (admin.passwordChangedAt && decoded.iat * 1000 < new Date(admin.passwordChangedAt).getTime() - 1000) {
      return res.status(401).json({ message: 'Your password was changed. Please log in again.' });
    }
  } catch (err) {
    console.error('Admin check failed:', err.message);
    return res.status(500).json({ message: 'Could not check the admin session' });
  }

  req.user = decoded.user;
  next();
};

module.exports = authMiddleware;
