const express = require("express");
const authMiddleware = require("../Middleware/authMiddleware");
const { getWhatsAppStatus, reconnectWhatsApp, unlinkWhatsApp, saveAlertRecipients, sendTestAlert } = require("../Services/whatsappBot");
const router = express.Router();

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Admin: is the order bot connected, and the QR code to link it
router.get(
  "/admin/whatsapp",
  authMiddleware,
  handle(async (req, res) => {
    res.set("Cache-Control", "no-store");
    res.status(200).json(await getWhatsAppStatus());
  })
);

// Admin: reconnect, keeping the linked phone
router.post(
  "/admin/whatsapp/reconnect",
  authMiddleware,
  handle(async (req, res) => {
    await reconnectWhatsApp();
    res.status(200).json({ message: "Reconnecting" });
  })
);

// Admin: unlink the phone and show a new QR code
router.post(
  "/admin/whatsapp/unlink",
  authMiddleware,
  handle(async (req, res) => {
    await unlinkWhatsApp();
    res.status(200).json({ message: "Unlinked. A new QR code is coming." });
  })
);

// Admin: the owners' numbers that get the new-order alert
router.put(
  "/admin/whatsapp/recipients",
  authMiddleware,
  handle(async (req, res) => {
    const recipients = await saveAlertRecipients(req.body.recipients);
    res.status(200).json({ message: "Saved", recipients });
  })
);

// Admin: send a test message to every owner number
router.post(
  "/admin/whatsapp/test",
  authMiddleware,
  handle(async (req, res) => {
    const result = await sendTestAlert();
    res.status(200).json(result);
  })
);

module.exports = router;
