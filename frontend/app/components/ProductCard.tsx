
"use client";

import Image from "next/image";

export type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  original_price: number;
  image: string | null;
  description?: string | null;
  stock?: number;
  is_active?: boolean;
};

type ProductCardProps = {
  product: Product;
  onAddToCart?: (product: Product) => void;
};

export default function ProductCard({
  product,
  onAddToCart,
}: ProductCardProps) {
  const imageSrc =
    product.image || "/images/products/Rolled Natural Coir Fiber Mat.png";

  return (
    <article className="gg-product-card">
      <div className="gg-product-image">
        <span className="gg-offer-badge">OFFER</span>

        <span className="gg-brand-badge">GO GREEN</span>

        <Image
          src={imageSrc}
          alt={product.name}
          width={600}
          height={450}
          className="gg-product-photo"
          unoptimized
        />
      </div>

      <div className="gg-product-details">
        <p className="gg-product-category">{product.category}</p>

        <h3 className="gg-product-name">{product.name}</h3>

        {product.description && (
          <p className="gg-product-description">
            {product.description}
          </p>
        )}

        <div className="gg-product-pricing">
          <span className="gg-current-price">
            ₹{Number(product.price).toLocaleString("en-IN")}
          </span>

          {Number(product.original_price) >
            Number(product.price) && (
            <span className="gg-original-price">
              ₹{Number(product.original_price).toLocaleString("en-IN")}
            </span>
          )}
        </div>

        <button
          type="button"
          className="gg-add-cart-button"
          onClick={() => onAddToCart?.(product)}
          disabled={product.stock === 0}
        >
          {product.stock === 0 ? "Out of Stock" : "Add to Cart"}
        </button>
      </div>
    </article>
  );
}
