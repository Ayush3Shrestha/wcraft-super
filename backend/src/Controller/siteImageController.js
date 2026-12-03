const SiteImage = require("../Model/siteImageModel");
const { SITE_IMAGE_SLOTS } = require("../Config/siteImageSlots");
const { toPublicPath, removeStoredImages } = require("../Middleware/uploadMiddleware");

const asMap = (docs) => Object.fromEntries(docs.map((d) => [d.slot, { image: d.image, alt: d.alt || "", updatedAt: d.updatedAt }]));

// GET /api/site-images: the photos the admin has set, by slot
exports.getSiteImages = async (req, res) => {
  try {
    const docs = await SiteImage.find({}, "slot image alt updatedAt").lean();
    // Browsers must check each time, so a changed photo shows straight away
    res.set("Cache-Control", "no-cache");
    res.status(200).json({ images: asMap(docs) });
  } catch (error) {
    res.status(500).json({ message: "Error fetching site images", error: error.message });
  }
};

// PUT /api/admin/site-images/:slot: a new photo (field "image") and/or alt text
exports.updateSiteImage = async (req, res) => {
  try {
    const { slot } = req.params;
    if (!SITE_IMAGE_SLOTS.includes(slot)) return res.status(404).json({ message: "Unknown image place" });

    const existing = await SiteImage.findOne({ slot });
    if (!req.file && !existing) return res.status(400).json({ message: "Choose a photo to upload" });

    const doc = existing || new SiteImage({ slot });
    const replaced = req.file && existing ? existing.image : null;
    if (req.file) doc.image = toPublicPath(req.file);
    if (req.body.alt !== undefined) doc.alt = String(req.body.alt).trim();
    await doc.save();

    // The old photo isn't used anywhere else
    if (replaced && replaced !== doc.image) removeStoredImages([replaced]);
    res.status(200).json({ message: "Photo saved", slot, image: { image: doc.image, alt: doc.alt || "", updatedAt: doc.updatedAt } });
  } catch (error) {
    if (error.name === "ValidationError") return res.status(400).json({ message: Object.values(error.errors)[0]?.message });
    res.status(500).json({ message: "Error saving the photo", error: error.message });
  }
};

// DELETE /api/admin/site-images/:slot: back to the built-in photo
exports.resetSiteImage = async (req, res) => {
  try {
    const { slot } = req.params;
    if (!SITE_IMAGE_SLOTS.includes(slot)) return res.status(404).json({ message: "Unknown image place" });
    const doc = await SiteImage.findOneAndDelete({ slot });
    if (doc) removeStoredImages([doc.image]);
    res.status(200).json({ message: "Back to the built-in photo", slot });
  } catch (error) {
    res.status(500).json({ message: "Error resetting the photo", error: error.message });
  }
};
