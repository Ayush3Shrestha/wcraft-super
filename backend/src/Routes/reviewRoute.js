const express = require("express");
const controller = require("../Controller/reviewController");
const authMiddleware = require("../Middleware/authMiddleware");
const rateLimit = require("../Middleware/rateLimit");
const router = express.Router();

// Customers can post a few reviews at a time, not floods
const reviewLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: "You've written several reviews in a short time. Please try again in a few minutes.",
});

// Public
router.get("/products/:productId/reviews", controller.getProductReviews);
router.post("/products/:productId/reviews", reviewLimit, controller.createProductReview);

// Admin
router.get("/admin/reviews", authMiddleware, controller.getAllReviews);
router.post("/admin/reviews", authMiddleware, controller.adminCreateReview);
router.patch("/admin/reviews/:id", authMiddleware, controller.adminUpdateReview);
router.delete("/admin/reviews/:id", authMiddleware, controller.adminDeleteReview);

module.exports = router;
