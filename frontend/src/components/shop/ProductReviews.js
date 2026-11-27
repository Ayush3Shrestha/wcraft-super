import React, { useEffect, useRef, useState } from "react";
import { CheckCircle, PenLine, Pin, Star } from "lucide-react";
import ApiService from "../../services/apiService";
import { MAX_REVIEW_WORDS, StarInput, Stars, countWords } from "./Stars";

const PAGE_SIZE = 6;
const EMPTY = { name: "", rating: 0, comment: "", website: "" };

const formatDate = (d) => new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

function Summary({ summary }) {
  return (
    <div className="wc-review-summary">
      <div className="wc-review-score">
        <span className="wc-review-average">{summary.count ? summary.average.toFixed(1) : "–"}</span>
        <Stars value={summary.average} size={16} />
        <span className="wc-review-total">
          {summary.count} review{summary.count === 1 ? "" : "s"}
        </span>
      </div>
      <ul className="wc-review-bars" aria-label="Reviews by rating">
        {[5, 4, 3, 2, 1].map((n) => {
          const count = summary.breakdown?.[n] || 0;
          return (
            <li key={n}>
              <span>
                {n} <Star size={11} aria-hidden="true" />
              </span>
              <span className="wc-review-bar" aria-hidden="true">
                <span style={{ width: summary.count ? `${(count / summary.count) * 100}%` : 0 }} />
              </span>
              <span className="wc-review-bar-count">
                {count}
                <span className="sr-only"> with {n} stars</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// onPosted(response) after a successful post; onCancel shows a Cancel button
function ReviewForm({ productId, onPosted, onCancel, autoFocus = false }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const words = countWords(form.comment);
  const firstStar = useRef(null);

  // Opened from "Write a review": start at the stars
  useEffect(() => {
    if (autoFocus) firstStar.current?.querySelector("input")?.focus({ preventScroll: true });
  }, [autoFocus]);

  const set = (field) => (value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function submit(e) {
    e.preventDefault();
    const found = {};
    if (!form.name.trim()) found.name = "Please add your name";
    if (!form.rating) found.rating = "Please choose a star rating";
    if (words > MAX_REVIEW_WORDS) found.comment = `Please keep it to ${MAX_REVIEW_WORDS} words`;
    setErrors(found);
    if (Object.keys(found).length) return;

    setSending(true);
    setError("");
    try {
      const res = await ApiService.createProductReview(productId, {
        name: form.name.trim(),
        rating: form.rating,
        comment: form.comment.trim(),
        website: form.website,
      });
      setForm(EMPTY);
      onPosted(res);
    } catch (err) {
      setError(err.message || "Couldn't send your review. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="wc-review-form" aria-labelledby="wc-review-form-title">
      <div className="wc-review-form-head">
        <h3 id="wc-review-form-title" className="wc-panel-title">
          Write a review
        </h3>
        {onCancel && (
          <button type="button" onClick={onCancel} className="wc-text-btn">
            Cancel
          </button>
        )}
      </div>

      <div ref={firstStar}>
        <span className="wc-field-label">
          Your rating <span aria-hidden="true">*</span>
        </span>
        <StarInput value={form.rating} onChange={set("rating")} invalid={!!errors.rating} describedBy={errors.rating ? "wc-review-rating-error" : undefined} />
        {errors.rating && (
          <p id="wc-review-rating-error" className="wc-field-error">
            {errors.rating}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="wc-review-name" className="wc-field-label">
          Your name <span aria-hidden="true">*</span>
        </label>
        <input
          id="wc-review-name"
          className={`wc-field ${errors.name ? "wc-invalid" : ""}`}
          value={form.name}
          maxLength={80}
          autoComplete="name"
          onChange={(e) => set("name")(e.target.value)}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? "wc-review-name-error" : undefined}
        />
        {errors.name && (
          <p id="wc-review-name-error" className="wc-field-error">
            {errors.name}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="wc-review-comment" className="wc-field-label">
          Your review <span className="wc-optional">(optional)</span>
        </label>
        <textarea
          id="wc-review-comment"
          className={`wc-field wc-review-textarea ${errors.comment || words > MAX_REVIEW_WORDS ? "wc-invalid" : ""}`}
          rows={4}
          value={form.comment}
          onChange={(e) => set("comment")(e.target.value)}
          placeholder="What did you like about this piece? How was the craftsmanship?"
          aria-describedby="wc-review-words"
        />
        <p id="wc-review-words" className={`wc-review-words ${words > MAX_REVIEW_WORDS ? "wc-over" : ""}`} aria-live="polite">
          {words} / {MAX_REVIEW_WORDS} words
        </p>
        {errors.comment && <p className="wc-field-error">{errors.comment}</p>}
      </div>

      {/* Left empty by people; bots fill it in */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="wc-review-website">Website</label>
        <input id="wc-review-website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set("website")(e.target.value)} />
      </div>

      {error && (
        <p className="wc-field-error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={sending} className="wc-btn wc-btn-primary">
        {sending ? "Sending..." : "Post review"}
      </button>
    </form>
  );
}

/** Reviews section of the product page: summary, list and the review form */
export default function ProductReviews({ productId, onSummary }) {
  const [data, setData] = useState({ reviews: [], summary: { average: 0, count: 0, breakdown: {} }, pagination: null });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  // With reviews, the form opens on request above the list
  const [formOpen, setFormOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const shownProduct = useRef(null);

  // A new product starts with the form closed and no message
  useEffect(() => {
    setFormOpen(false);
    setNotice("");
  }, [productId]);

  useEffect(() => {
    let cancelled = false;
    // A new product shows placeholders; a reload after posting keeps the
    // current reviews on screen until the new list arrives
    if (shownProduct.current !== productId) {
      shownProduct.current = productId;
      setLoading(true);
    }
    setPage(1);
    ApiService.getProductReviews(productId, { page: 1, limit: PAGE_SIZE })
      .then((res) => {
        if (cancelled) return;
        setData(res);
        onSummary?.(res.summary);
      })
      .catch(() => {})
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [productId, reloadKey]); // eslint-disable-line react-hooks/exhaustive-deps

  async function showMore() {
    setLoadingMore(true);
    try {
      const res = await ApiService.getProductReviews(productId, { page: page + 1, limit: PAGE_SIZE });
      setData((d) => ({ ...res, reviews: [...d.reviews, ...res.reviews] }));
      setPage((p) => p + 1);
    } finally {
      setLoadingMore(false);
    }
  }

  const { reviews, summary, pagination } = data;
  const hasReviews = reviews.length > 0;

  const posted = (res) => {
    setNotice(res.message);
    setFormOpen(false);
    if (res.status === "published") setReloadKey((k) => k + 1);
  };

  const noticeBox = notice && (
    <div className="wc-alert wc-alert-success mb-6" role="status">
      <CheckCircle size={18} className="flex-shrink-0" />
      <p className="flex-1">{notice}</p>
      <button type="button" className="text-xs underline" onClick={() => setNotice("")}>
        Dismiss
      </button>
    </div>
  );

  return (
    <section id="reviews" className="mt-16 lg:mt-20 scroll-mt-28" aria-labelledby="wc-reviews-title">
      <span className="wc-eyebrow">What customers say</span>
      <h2 id="wc-reviews-title" className="text-3xl mt-1 mb-8">
        Customer <span className="wc-accent">reviews</span>
      </h2>

      {loading ? (
        <div className="wc-skeleton h-48" aria-hidden="true" />
      ) : !hasReviews ? (
        <>
          {noticeBox}
          {/* No reviews yet: the invitation and the form share one card */}
          <div className="wc-panel wc-review-empty">
            <div className="wc-review-empty-intro">
              <Stars value={0} size={26} />
              <p className="text-2xl mb-2" style={{ fontFamily: "var(--wc-font-serif, Georgia, serif)" }}>
                No reviews yet
              </p>
              <p className="text-sm" style={{ color: "var(--wc-ink-muted)" }}>
                Own this piece? Be the first to share what you think of it: the detail, the finish, how it arrived. Your review helps other
                buyers choose.
              </p>
            </div>
            <ReviewForm productId={productId} onPosted={posted} />
          </div>
        </>
      ) : (
        <div className="grid lg:grid-cols-3 gap-8 items-start">
          <div className="wc-panel space-y-5 lg:sticky lg:top-28">
            <Summary summary={summary} />
            {!formOpen && (
              <button type="button" onClick={() => setFormOpen(true)} className="wc-btn wc-btn-primary w-full">
                <PenLine size={15} aria-hidden="true" /> Write a review
              </button>
            )}
          </div>

          <div className="lg:col-span-2">
            {noticeBox}
            {formOpen && (
              <div className="wc-panel mb-6">
                <ReviewForm productId={productId} onPosted={posted} onCancel={() => setFormOpen(false)} autoFocus />
              </div>
            )}
            <ul className="space-y-4">
              {reviews.map((r) => (
                <li key={r._id} className={`wc-review ${r.featured ? "wc-featured" : ""}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="wc-review-avatar" aria-hidden="true">
                        {r.name?.[0]?.toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="wc-review-name">{r.name}</p>
                        <time dateTime={r.createdAt} className="wc-review-date">
                          {formatDate(r.createdAt)}
                        </time>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {r.featured && (
                        <span className="wc-review-pin">
                          <Pin size={11} aria-hidden="true" /> Featured
                        </span>
                      )}
                      <Stars value={r.rating} />
                    </div>
                  </div>
                  {r.comment && <p className="wc-review-comment">{r.comment}</p>}
                </li>
              ))}
            </ul>
            {pagination && page < pagination.totalPages && (
              <button type="button" onClick={showMore} disabled={loadingMore} className="wc-btn wc-btn-soft w-full mt-4">
                {loadingMore ? "Loading..." : `Show more reviews (${pagination.totalReviews - reviews.length} more)`}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
