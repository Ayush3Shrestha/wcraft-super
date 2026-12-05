const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Admin = require("../Model/adminModel");
const authMiddleware = require("../Middleware/authMiddleware");
const rateLimit = require("../Middleware/rateLimit");
const router = express.Router();

// A handful of login tries per visitor, so passwords can't be guessed in bulk
const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many login attempts. Please wait 15 minutes and try again.",
});

// Admin login
router.post("/admin/login", loginLimit, async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: "Username and password are required" });
    }

    // Same message for unknown user and wrong password, so usernames can't be probed
    const admin = await Admin.findOne({ username });
    if (!admin) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, admin.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Generate JWT token
    const payload = {
      user: {
        id: admin._id,
        username: admin.username,
        isAdmin: true
      }
    };

    const token = jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "8h" }
    );

    res.json({
      message: "Login successful",
      token,
      admin: {
        id: admin._id,
        username: admin.username
      }
    });
  } catch (error) {
    console.error("Admin login error:", error);
    res.status(500).json({ message: "Server error during login", error: error.message });
  }
});

// Create admin (protected route)
router.post("/admin/create", authMiddleware, async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: "Username and password are required" });
    }

    // Check if admin already exists
    const existingAdmin = await Admin.findOne({ username });
    if (existingAdmin) {
      return res.status(400).json({ message: "Admin with this username already exists" });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new admin
    const newAdmin = new Admin({
      username,
      passwordHash: hashedPassword
    });

    await newAdmin.save();

    res.status(201).json({
      message: "Admin created successfully",
      admin: {
        id: newAdmin._id,
        username: newAdmin.username
      }
    });
  } catch (error) {
    console.error("Admin creation error:", error);
    res.status(500).json({ message: "Error creating admin", error: error.message });
  }
});

// Get admin profile (protected route)
router.get("/admin/profile", authMiddleware, async (req, res) => {
  try {
    const admin = await Admin.findById(req.user.id).select("-passwordHash");
    if (!admin) {
      return res.status(401).json({ message: "Admin account no longer exists" });
    }
    res.json({ admin });
  } catch (error) {
    console.error("Get admin profile error:", error);
    res.status(500).json({ message: "Error fetching admin profile", error: error.message });
  }
});

// Initialize default admin (for first-time setup)
router.post("/admin/init", async (req, res) => {
  try {
    // Check if any admin exists
    const adminCount = await Admin.countDocuments();
    if (adminCount > 0) {
      return res.status(400).json({ message: "Admin already exists. Use /admin/login to authenticate." });
    }

    // Create the first admin from environment variables. There is no default
    // password: without a strong ADMIN_PASSWORD nothing is created.
    const defaultUsername = process.env.ADMIN_USERNAME || "admin";
    const defaultPassword = process.env.ADMIN_PASSWORD || "";
    if (defaultPassword.length < 12) {
      return res.status(500).json({ message: "Set ADMIN_PASSWORD (at least 12 characters) in the server's .env first" });
    }

    console.log("Creating default admin with username:", defaultUsername);

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(defaultPassword, salt);

    const defaultAdmin = new Admin({
      username: defaultUsername,        // <-- MATCH SCHEMA FIELD
      passwordHash: hashedPassword      // <-- MATCH SCHEMA FIELD
    });

    await defaultAdmin.save();

    res.status(201).json({
      message: "Default admin created successfully",
      username: defaultUsername,
      note: "Please login with these credentials and change the password"
    });
  } catch (error) {
    console.error("Admin initialization error:", error);
    res.status(500).json({ message: "Error initializing admin", error: error.message });
  }
});

// Few tries at the current password, so it can't be guessed through this form
const passwordLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: "Too many password change attempts. Please wait 15 minutes and try again.",
});

const MIN_PASSWORD_LENGTH = 10;

// Change the signed-in admin's password. Signs out every other device and
// returns a fresh token so this session carries on.
router.put("/admin/password", authMiddleware, passwordLimit, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Enter your current password and a new one" });
    }

    const admin = await Admin.findById(req.user.id);
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    if (!(await bcrypt.compare(String(currentPassword), admin.passwordHash))) {
      return res.status(400).json({ message: "Your current password isn't right", field: "currentPassword" });
    }

    const next = String(newPassword);
    const problem =
      next.length < MIN_PASSWORD_LENGTH
        ? `Use at least ${MIN_PASSWORD_LENGTH} characters`
        : next.length > 128
        ? "Use at most 128 characters"
        : next === String(currentPassword)
        ? "The new password must be different from the current one"
        : next.toLowerCase().includes(admin.username.toLowerCase())
        ? "Don't use your username in the password"
        : /^(.)\1+$/.test(next) || /^(admin|password|welcome)/i.test(next)
        ? "That password is too easy to guess"
        : null;
    if (problem) return res.status(400).json({ message: problem, field: "newPassword" });

    admin.passwordHash = await bcrypt.hash(next, await bcrypt.genSalt(12));
    admin.passwordChangedAt = new Date();
    await admin.save();

    const token = jwt.sign(
      { user: { id: admin._id, username: admin.username, isAdmin: true } },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "8h" }
    );
    console.log(`🔐 Admin "${admin.username}" changed their password; other sessions are signed out`);
    res.status(200).json({ message: "Password changed. Other devices have been signed out.", token });
  } catch (error) {
    console.error("Change password error:", error);
    res.status(500).json({ message: "Couldn't change the password", error: error.message });
  }
});

module.exports = router;


