const mongoose = require("mongoose");
const { SITE_IMAGE_SLOTS } = require("../Config/siteImageSlots");

// The photo the admin chose for one place on the website (a "slot"), such
// as the home page banner. A slot without a document shows the built-in photo.
const siteImageSchema = new mongoose.Schema(
  {
    slot: { type: String, enum: SITE_IMAGE_SLOTS, required: true, unique: true },
    image: { type: String, required: true }, // /uploads/site/<file>
    alt: { type: String, trim: true, maxlength: 160 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SiteImage", siteImageSchema);
