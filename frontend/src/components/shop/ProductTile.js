import React from "react";
import { Link } from "react-router-dom";
import { Eye, ShoppingCart } from "lucide-react";
import { useCurrency } from "../../lib/currency";
import { Stars } from "./Stars";
import {
  fallbackToPlaceholder,
  isCustomSilver,
  isInStock,
  isPriceOnRequest,
  isSilver,
  priceLabel,
  productImage,
  showsTotal,
  variantLabel,
} from "../../lib/productDisplay";

/**
 * Product card in the prototype's style: photo on top (or on the left with
 * layout="row"), marigold or crimson body with meta, title and price.
 * light: stone-coloured body with the description and an add button
 * (used for related products).
 */
export default function ProductTile({ product, onAddToCart, crimson = false, layout = "grid", light = false }) {
  const { format } = useCurrency();
  const url = `/product/${product._id}`;
  const custom = isCustomSilver(product);
  const row = layout === "row";
  const soldOut = !isInStock(product);
  const addLabel = soldOut ? `${product.title} is out of stock` : custom ? `Customize ${product.title}` : `Add ${product.title} to cart`;
  const detailed = row || light;
  // Silver is shown per tola (rate + making), unless the admin shows the total.
  // Custom pieces always are: their weight is chosen on the product page.
  const onRequest = isPriceOnRequest(product);
  const perTola = !onRequest && (custom || (isSilver(product) && !showsTotal(product))) && product.pricing?.silverRate != null;

  return (
    <article className={`wc-product-card group ${crimson && !light ? "wc-crimson" : ""} ${light ? "wc-light" : ""} ${row ? "wc-row" : ""}`}>
      <div className="wc-product-photo">
        <Link to={url} tabIndex={-1} aria-hidden="true">
          <img src={productImage(product)} onError={fallbackToPlaceholder} alt={product.title} loading="lazy" decoding="async" />
        </Link>
        {soldOut ? (
          <span className="wc-tag wc-tag-sold-out">Out of stock</span>
        ) : (
          isSilver(product) && !onRequest && <span className="wc-tag">Live price</span>
        )}
        <div className="absolute top-2 right-2 flex flex-col gap-2">
          <Link to={url} className="wc-icon-btn" aria-label={`View ${product.title}`}>
            <Eye size={16} />
          </Link>
          <button type="button" onClick={() => onAddToCart(product)} disabled={soldOut} className="wc-icon-btn" aria-label={addLabel} title={soldOut ? "Out of stock" : undefined}>
            <ShoppingCart size={16} />
          </button>
        </div>
      </div>
      <div className="wc-product-body p-5 flex flex-col flex-1 min-w-0">
        {/* Cards never show a silver piece's weight; the product page does */}
        <p className="wc-product-meta truncate">
          {[product.category?.name, isSilver(product) && !custom ? null : variantLabel(product)].filter(Boolean).join(" · ")}
        </p>
        <h3 className="wc-product-title text-lg leading-snug mt-1 mb-3">
          <Link to={url} className="hover:underline">
            {product.title}
          </Link>
        </h3>
        {product.ratingCount > 0 && (
          <p className="wc-card-rating">
            <Stars value={product.ratingAverage} size={12} />
            <span>
              {product.ratingAverage.toFixed(1)} ({product.ratingCount})
            </span>
          </p>
        )}
        {detailed && product.description && <p className="wc-product-desc text-sm mb-4 line-clamp-2">{product.description}</p>}
        <div className={`mt-auto flex items-center justify-between gap-2 ${perTola ? "wc-per-tola" : ""}`}>
          <span className="wc-product-price">
            {priceLabel(product, format)}
            {perTola && (
              <span className="wc-price-suffix">
                {custom
                  ? "per tola (silver rate + making)"
                  : "(Silver Rate + Making Charge)\nper tola × weight"}
              </span>
            )}
          </span>
          {detailed ? (
            <button type="button" onClick={() => onAddToCart(product)} disabled={soldOut} className="wc-btn wc-btn-primary wc-btn-sm" aria-label={addLabel}>
              {soldOut ? "Out of stock" : custom ? "Customize" : "Add to cart"}
            </button>
          ) : (
            <Link to={url} className="wc-product-link">
              Details ›
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
