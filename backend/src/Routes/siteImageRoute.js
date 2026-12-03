const express = require("express");
const controller = require("../Controller/siteImageController");
const authMiddleware = require("../Middleware/authMiddleware");
const { siteImage } = require("../Middleware/uploadMiddleware");
const router = express.Router();

// Public: which photos the home and about pages show
router.get("/site-images", controller.getSiteImages);

// Admin
router.put("/admin/site-images/:slot", authMiddleware, siteImage, controller.updateSiteImage);
router.delete("/admin/site-images/:slot", authMiddleware, controller.resetSiteImage);

module.exports = router;
