const mongoose = require("mongoose");
const Review = require("../Model/reviewModel");
const Product = require("../Model/productModel");

const { MAX_WORDS, STATUSES } = Review;
const PUBLIC_FIELDS = "name rating comment featured createdAt";

// New reviews from customers go live at once, unless the shop wants to
// approve each one first (REVIEWS_NEED_APPROVAL=true in .env)
const needsApproval = () => /^(true|1|yes|on)$/i.test(String(process.env.REVIEWS_NEED_APPROVAL || "").trim());

const isId = (id) => mongoose.Types.ObjectId.isValid(String(id));

const validationResponse = (res, error) =>
  res.status(400).json({
    message: Object.values(error.errors || {})[0]?.message || "Please check the review",
    errors: Object.fromEntries(Object.entries(error.errors || {}).map(([path, err]) => [path, err.message])),
  });

// Fields a review can be given, from either the shop or the admin
function reviewFields(body) {
  const fields = {};
  if (body.name !== undefined) fields.name = String(body.name).trim();
  if (body.rating !== undefined) fields.rating = Number(body.rating);
  if (body.comment !== undefined) fields.comment = String(body.comment).trim();
  return fields;
}

// Average, count and how many reviews gave each number of stars
async function ratingSummary(productId) {
  const rows = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(String(productId)), status: "published" } },
    { $group: { _id: "$rating", count: { $sum: 1 } } },
  ]);
  const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let count = 0;
  let total = 0;
  for (const row of rows) {
    breakdown[row._id] = row.count;
    count += row.count;
    total += row._id * row.count;
  }
  return { average: count ? Math.round((total / count) * 10) / 10 : 0, count, breakdown };
}

// ---------------------------------------------------------------------------
// Public
// ---------------------------------------------------------------------------

// GET /api/products/:productId/reviews: published reviews, featured first
exports.getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;
    if (!isId(productId)) return res.status(404).json({ message: "Product not found" });
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const filter = { product: productId, status: "published" };

    const [reviews, summary] = await Promise.all([
      Review.find(filter, PUBLIC_FIELDS)
        .sort({ featured: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ratingSummary(productId),
    ]);
    res.status(200).json({
      reviews,
      summary,
      pagination: { currentPage: page, totalPages: Math.max(1, Math.ceil(summary.count / limit)), totalReviews: summary.count },
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching reviews", error: error.message });
  }
};

// POST /api/products/:productId/reviews: a customer writes a review
exports.createProductReview = async (req, res) => {
  try {
    const { productId } = req.params;
    const product = isId(productId) ? await Product.findById(productId, "isActive title").lean() : null;
    if (!product || product.isActive === false) return res.status(404).json({ message: "Product not found" });

    // Hidden field only bots fill in: answer as if it worked, save nothing
    if (req.body.website) return res.status(201).json({ message: "Thank you for your review!", status: "published" });

    const review = new Review({
      ...reviewFields(req.body),
      product: productId,
      status: needsApproval() ? "pending" : "published",
      source: "customer",
    });
    await review.save();
    await Review.refreshProductRating(productId);

    res.status(201).json({
      message:
        review.status === "pending"
          ? "Thank you! Your review will appear once the shop has checked it."
          : "Thank you for your review!",
      status: review.status,
      review: { _id: review._id, name: review.name, rating: review.rating, comment: review.comment, featured: false, createdAt: review.createdAt },
    });
  } catch (error) {
    if (error.name === "ValidationError") return validationResponse(res, error);
    res.status(500).json({ message: "Error saving your review", error: error.message });
  }
};

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

// GET /api/admin/reviews?status=&productId=&rating=&search=&page=
exports.getAllReviews = async (req, res) => {
  try {
    const { status, productId, rating, search } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));

    const filter = {};
    if (STATUSES.includes(status)) filter.status = status;
    if (status === "featured") filter.featured = true;
    if (productId && isId(productId)) filter.product = productId;
    if (Number(rating) >= 1 && Number(rating) <= 5) filter.rating = Number(rating);
    const term = String(search || "").trim();
    if (term) {
      const pattern = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      const products = await Product.find({ title: pattern }, "_id").lean();
      filter.$or = [{ name: pattern }, { comment: pattern }, { product: { $in: products.map((p) => p._id) } }];
    }

    const [reviews, total, counts] = await Promise.all([
      Review.find(filter)
        .populate("product", "title images")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Review.countDocuments(filter),
      Review.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    ]);
    const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
    counts.forEach((c) => (byStatus[c._id] = c.count));
    byStatus.featured = await Review.countDocuments({ featured: true });

    res.status(200).json({
      reviews,
      counts: byStatus,
      pagination: { currentPage: page, totalPages: Math.max(1, Math.ceil(total / limit)), totalReviews: total },
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching reviews", error: error.message });
  }
};

// POST /api/admin/reviews: the admin adds a review (e.g. one given in the shop)
exports.adminCreateReview = async (req, res) => {
  try {
    const { productId } = req.body;
    const product = isId(productId) ? await Product.findById(productId, "_id").lean() : null;
    if (!product) return res.status(400).json({ message: "Choose a product", errors: { product: "Choose a product" } });

    const review = new Review({
      ...reviewFields(req.body),
      product: productId,
      status: STATUSES.includes(req.body.status) ? req.body.status : "published",
      featured: req.body.featured === true || req.body.featured === "true",
      source: "admin",
    });
    await review.save();
    await Review.refreshProductRating(productId);
    await review.populate("product", "title images");
    res.status(201).json({ message: "Review added", review });
  } catch (error) {
    if (error.name === "ValidationError") return validationResponse(res, error);
    res.status(500).json({ message: "Error adding the review", error: error.message });
  }
};

// PATCH /api/admin/reviews/:id: publish, hide, feature or edit
exports.adminUpdateReview = async (req, res) => {
  try {
    const review = isId(req.params.id) ? await Review.findById(req.params.id) : null;
    if (!review) return res.status(404).json({ message: "Review not found" });

    Object.assign(review, reviewFields(req.body));
    if (req.body.status !== undefined) {
      if (!STATUSES.includes(req.body.status)) return res.status(400).json({ message: "Unknown status" });
      review.status = req.body.status;
    }
    if (req.body.featured !== undefined) review.featured = req.body.featured === true || req.body.featured === "true";
    // Only a shown review can be featured
    if (review.status !== "published") review.featured = false;

    await review.save();
    await Review.refreshProductRating(review.product);
    await review.populate("product", "title images");
    res.status(200).json({ message: "Review updated", review });
  } catch (error) {
    if (error.name === "ValidationError") return validationResponse(res, error);
    res.status(500).json({ message: "Error updating the review", error: error.message });
  }
};

// DELETE /api/admin/reviews/:id
exports.adminDeleteReview = async (req, res) => {
  try {
    const review = isId(req.params.id) ? await Review.findByIdAndDelete(req.params.id) : null;
    if (!review) return res.status(404).json({ message: "Review not found" });
    await Review.refreshProductRating(review.product);
    res.status(200).json({ message: "Review deleted" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting the review", error: error.message });
  }
};

exports.MAX_WORDS = MAX_WORDS;
