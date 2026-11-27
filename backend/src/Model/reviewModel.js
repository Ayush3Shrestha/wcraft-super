const mongoose = require("mongoose");

// A customer's review of one product: 1 to 5 stars and an optional comment.
// Customers write them from the product page; the admin can also add them,
// and can feature (pin to the top), hide or delete any review.

const MAX_WORDS = 600;
const STATUSES = ["published", "pending", "hidden"];

const countWords = (text = "") => String(text).trim().split(/\s+/).filter(Boolean).length;

const reviewSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    name: { type: String, required: [true, "Please add your name"], trim: true, maxlength: [80, "Name is too long"] },
    rating: {
      type: Number,
      required: [true, "Please choose a star rating"],
      min: [1, "Rating must be 1 to 5 stars"],
      max: [5, "Rating must be 1 to 5 stars"],
      validate: { validator: Number.isInteger, message: "Rating must be a whole number of stars" },
    },
    comment: {
      type: String,
      trim: true,
      // Words are the real limit; this only stops absurdly long text
      maxlength: [6000, "The comment is too long"],
      validate: { validator: (v) => countWords(v) <= MAX_WORDS, message: `The comment can be at most ${MAX_WORDS} words` },
    },
    // published: shown on the shop; pending: waiting for the admin; hidden: removed from view by the admin
    status: { type: String, enum: STATUSES, default: "published", index: true },
    // Featured reviews are shown first on the product page
    featured: { type: Boolean, default: false },
    // Who wrote it in: the customer on the website, or the admin
    source: { type: String, enum: ["customer", "admin"], default: "customer" },
  },
  { timestamps: true }
);

reviewSchema.index({ product: 1, status: 1, featured: -1, createdAt: -1 });

/**
 * Recalculates a product's ratingAverage and ratingCount from its published
 * reviews. Called after any review is added, changed or deleted.
 */
reviewSchema.statics.refreshProductRating = async function (productId) {
  if (!productId) return;
  const id = new mongoose.Types.ObjectId(String(productId?._id || productId));
  const [summary] = await this.aggregate([
    { $match: { product: id, status: "published" } },
    { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  // Written to the collection directly: rating changes shouldn't count as
  // product edits (updatedAt), and the product model needn't be loaded here
  await mongoose.connection.collection("products").updateOne(
    { _id: id },
    { $set: { ratingAverage: summary ? Math.round(summary.average * 10) / 10 : 0, ratingCount: summary?.count || 0 } }
  );
};

const Review = mongoose.model("Review", reviewSchema);
module.exports = Review;
module.exports.MAX_WORDS = MAX_WORDS;
module.exports.STATUSES = STATUSES;
module.exports.countWords = countWords;
