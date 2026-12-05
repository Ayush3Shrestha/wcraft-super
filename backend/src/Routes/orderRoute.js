const express = require("express");
const router = express.Router();
const {
  createOrder,
  getOrders,
  getOrderById,
  updateOrder,
  deleteOrder,
  isAdminRequest,
} = require("../Controller/orderController");
const auth = require("../Middleware/authMiddleware");
const rateLimit = require("../Middleware/rateLimit");

// Each order emails the shop and the customer and can message them on
// WhatsApp, so a visitor can only place a few per hour. Orders entered in the
// admin panel aren't limited.
const orderLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: "You've placed several orders in a short time. Please try again later or contact us directly.",
  skip: isAdminRequest,
});

// Order routes
router.post("/orders", orderLimit, createOrder); // Public route for customers to place orders
router.get("/orders", auth, getOrders); // Admin only
router.get("/orders/:orderId", auth, getOrderById); // Admin only
router.put("/orders/:orderId", auth, updateOrder); // Admin only
router.delete("/orders/:orderId", auth, deleteOrder); // Admin only
router.put("/orders/:orderId/status", auth, updateOrder); // Admin only - update status

module.exports = router;
