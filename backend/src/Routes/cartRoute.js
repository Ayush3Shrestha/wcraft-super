const express = require('express');
const router = express.Router();
const cartController = require('../Controller/cartController');
const rateLimit = require('../Middleware/rateLimit');

// Checkout can notify the shop, so a visitor can only check out a few times per hour
const checkoutLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: "You've checked out several times in a short time. Please try again later or contact us directly.",
});

// Cart routes (all public - session-based, no auth required)

// Get cart by session ID
router.get('/cart/:sessionId', cartController.getCart);

// Add item to cart
router.post('/cart/:sessionId/add', cartController.addToCart);

// Update cart item quantity or customization
router.put('/cart/:sessionId/item/:itemId', cartController.updateCartItem);

// Remove item from cart
router.delete('/cart/:sessionId/item/:itemId', cartController.removeFromCart);

// Clear entire cart
router.delete('/cart/:sessionId', cartController.clearCart);

// Update customer information for checkout
router.put('/cart/:sessionId/customer', cartController.updateCustomerInfo);

// Generate WhatsApp checkout URL
router.post('/cart/:sessionId/checkout', checkoutLimit, cartController.generateCheckoutUrl);

module.exports = router;
