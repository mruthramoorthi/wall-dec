import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import request from '../../api/client.js';
import CustomerNavbar from '../../components/CustomerNavbar.jsx';
import CartDrawer from '../../components/CartDrawer.jsx';
import { getImageUrl } from '../../utils/apiConfig.js';
import { logSearchDemand } from '../../api/orders.js';
import { getActiveOffers } from '../../api/offers.js';

/* ── Helper: Render Star Rating ── */
function StarRating({ rating = 0, size = '0.9rem', showNumber = true, totalCount = null }) {
  const num = Number(rating || 0);
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: size }}>
      <div style={{ display: 'flex', color: '#f59e0b', letterSpacing: '1px' }}>
        {[1, 2, 3, 4, 5].map((star) => {
          const isFull = num >= star;
          const isHalf = !isFull && num >= star - 0.5;
          return (
            <span key={star} style={{ lineHeight: 1 }}>
              {isFull ? '★' : isHalf ? '★' : '☆'}
            </span>
          );
        })}
      </div>
      {showNumber && (
        <span style={{ fontSize: '0.85em', fontWeight: 700, color: 'var(--text-secondary)' }}>
          {num > 0 ? num.toFixed(1) : 'New'}
          {totalCount !== null && (
            <span style={{ fontWeight: 400, color: 'var(--text-light)', marginLeft: '0.2rem' }}>
              ({totalCount})
            </span>
          )}
        </span>
      )}
    </div>
  );
}

/* ── Interactive Star Rating Input for Reviews ── */
function StarRatingPicker({ value, onChange }) {
  const [hoverVal, setHoverVal] = useState(0);

  return (
    <div style={{ display: 'flex', gap: '0.35rem', cursor: 'pointer' }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onMouseEnter={() => setHoverVal(star)}
          onMouseLeave={() => setHoverVal(0)}
          onClick={() => onChange(star)}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            fontSize: '1.75rem',
            color: (hoverVal || value) >= star ? '#f59e0b' : '#cbd5e1',
            cursor: 'pointer',
            transition: 'transform 0.15s ease, color 0.15s ease',
            transform: (hoverVal || value) >= star ? 'scale(1.15)' : 'scale(1)'
          }}
          title={`${star} Star${star > 1 ? 's' : ''}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

/* ── Helper: Calculate Best Applicable Offer For A Product & Quantity ── */
export function calculateProductOffer(product, offers = [], quantity = 1) {
  if (!product || !offers || !offers.length) {
    const basePrice = Number(product?.selling_price_per_piece || 0);
    return {
      hasOffer: false,
      offer: null,
      originalPrice: basePrice,
      discountedPrice: basePrice,
      discountPerPiece: 0,
      discountPercent: 0,
      badgeText: null,
      upcomingTier: null
    };
  }

  const basePrice = Number(product.selling_price_per_piece || 0);
  if (basePrice <= 0) {
    return {
      hasOffer: false,
      offer: null,
      originalPrice: 0,
      discountedPrice: 0,
      discountPerPiece: 0,
      discountPercent: 0,
      badgeText: null,
      upcomingTier: null
    };
  }

  let bestOffer = null;
  let maxDiscountPerPiece = 0;
  let bestBadge = null;
  let bestUpcomingTier = null;

  for (const offer of offers) {
    if (!offer.is_active) continue;

    // Check target scope
    const targetType = offer.target_type;
    let targetUids = [];
    try {
      targetUids = Array.isArray(offer.target_uids)
        ? offer.target_uids
        : (typeof offer.target_uids === 'string' ? JSON.parse(offer.target_uids || '[]') : []);
    } catch {
      targetUids = [];
    }

    let isMatch = false;
    if (targetType === 'all') {
      isMatch = true;
    } else if (targetType === 'product') {
      isMatch = targetUids.some((uid) => String(uid) === String(product.product_name_uid));
    } else if (targetType === 'design') {
      isMatch = targetUids.some((uid) => String(uid) === String(product.design_name_uid));
    } else if (targetType === 'size') {
      const sizeStr = `${product.width_ft}x${product.height_ft}`;
      isMatch = targetUids.some((s) => s === sizeStr || s === product.size_name);
    }

    if (!isMatch) continue;

    const minQty = Number(offer.min_qty || 1);
    let discountPerPiece = 0;
    let upcomingTier = null;

    if (offer.discount_type === 'percentage') {
      if (quantity >= minQty) {
        discountPerPiece = (basePrice * Number(offer.discount_value || 0)) / 100;
      } else {
        upcomingTier = { min_qty: minQty, discount_text: `${offer.discount_value}% OFF` };
      }
    } else if (offer.discount_type === 'flat') {
      if (quantity >= minQty) {
        discountPerPiece = Number(offer.discount_value || 0);
      } else {
        upcomingTier = { min_qty: minQty, discount_text: `₹${offer.discount_value} OFF` };
      }
    } else if (offer.discount_type === 'tier') {
      let tiers = [];
      try {
        tiers = Array.isArray(offer.tier_rules)
          ? offer.tier_rules
          : (typeof offer.tier_rules === 'string' ? JSON.parse(offer.tier_rules || '[]') : []);
      } catch {
        tiers = [];
      }

      // Sort tiers descending by min_qty
      const sorted = [...tiers].sort((a, b) => Number(b.min_qty) - Number(a.min_qty));
      const matchedTier = sorted.find((t) => quantity >= Number(t.min_qty));

      if (matchedTier) {
        if (matchedTier.discount_type === 'percent') {
          discountPerPiece = (basePrice * Number(matchedTier.discount_value || 0)) / 100;
        } else {
          discountPerPiece = Number(matchedTier.discount_value || 0);
        }
      }

      // Check upcoming tier
      const ascending = [...tiers].sort((a, b) => Number(a.min_qty) - Number(b.min_qty));
      const nextTier = ascending.find((t) => Number(t.min_qty) > quantity);
      if (nextTier) {
        upcomingTier = {
          min_qty: Number(nextTier.min_qty),
          discount_text: nextTier.discount_type === 'percent' ? `${nextTier.discount_value}% OFF` : `₹${nextTier.discount_value} OFF`
        };
      }
    }

    discountPerPiece = Math.min(basePrice, Math.max(0, discountPerPiece));

    if (discountPerPiece > maxDiscountPerPiece) {
      maxDiscountPerPiece = discountPerPiece;
      bestOffer = offer;
      bestBadge = offer.badge_text || null;
      bestUpcomingTier = upcomingTier;
    }
  }

  const finalDiscount = maxDiscountPerPiece;
  const discountedPrice = Math.max(0, basePrice - finalDiscount);
  const discountPercent = basePrice > 0 ? Math.round((finalDiscount / basePrice) * 100) : 0;

  return {
    hasOffer: finalDiscount > 0,
    offer: bestOffer,
    originalPrice: basePrice,
    discountedPrice: discountedPrice,
    discountPerPiece: finalDiscount,
    discountPercent: discountPercent,
    badgeText: bestBadge || (discountPercent > 0 ? `${discountPercent}% OFF` : null),
    upcomingTier: bestUpcomingTier
  };
}

/* ── Dynamic Left & Right Tower Offer Banners ── */
function OfferBannerTower({ offer, position = 'left', products = [], onSelectProduct }) {
  const [slideIndex, setSlideIndex] = useState(0);

  if (!offer) return null;

  // Filter matching products for dynamic slideshow reel
  const targetType = offer.target_type;
  let targetUids = [];
  try {
    targetUids = Array.isArray(offer.target_uids)
      ? offer.target_uids
      : (typeof offer.target_uids === 'string' ? JSON.parse(offer.target_uids || '[]') : []);
  } catch {
    targetUids = [];
  }

  const matchingProducts = products.filter((p) => {
    if (targetType === 'all') return true;
    if (targetType === 'product') return targetUids.some((uid) => String(uid) === String(p.product_name_uid));
    if (targetType === 'design') return targetUids.some((uid) => String(uid) === String(p.design_name_uid));
    if (targetType === 'size') return targetUids.some((s) => s === `${p.width_ft}x${p.height_ft}`);
    return false;
  });

  const reelProducts = matchingProducts.length > 0 ? matchingProducts : products.slice(0, 10);

  const hasMediaFile = Boolean(offer.media_filename);
  const isVideo =
    offer.media_type === 'video' ||
    (hasMediaFile && /\.(mp4|webm|mov)$/i.test(offer.media_filename));
  const isGifOrImg =
    (offer.media_type === 'image' || offer.media_type === 'gif') && hasMediaFile;
  const isDynamicSlideshow =
    offer.media_type === 'dynamic_slideshow' || (!hasMediaFile && !isVideo);

  // Auto-cycle dynamic product reel
  useEffect(() => {
    if (!isDynamicSlideshow || reelProducts.length <= 1) return;
    const interval = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % reelProducts.length);
    }, 3200);
    return () => clearInterval(interval);
  }, [isDynamicSlideshow, reelProducts.length]);

  const activeSlideProduct = reelProducts[slideIndex] || null;
  const slideOriginalPrice = Number(activeSlideProduct?.selling_price_per_piece || 0);

  // Calculate discount for active slide product
  let slideDiscountedPrice = slideOriginalPrice;
  if (offer.discount_type === 'percentage') {
    slideDiscountedPrice = Math.max(0, slideOriginalPrice - (slideOriginalPrice * Number(offer.discount_value || 0)) / 100);
  } else if (offer.discount_type === 'flat') {
    slideDiscountedPrice = Math.max(0, slideOriginalPrice - Number(offer.discount_value || 0));
  } else if (offer.discount_type === 'tier') {
    try {
      const tiers = Array.isArray(offer.tier_rules) ? offer.tier_rules : JSON.parse(offer.tier_rules || '[]');
      const firstTier = tiers[0];
      if (firstTier) {
        slideDiscountedPrice = firstTier.discount_type === 'percent'
          ? Math.max(0, slideOriginalPrice - (slideOriginalPrice * Number(firstTier.discount_value || 0)) / 100)
          : Math.max(0, slideOriginalPrice - Number(firstTier.discount_value || 0));
      }
    } catch { }
  }

  const accent = offer.accent_color || '#ef4444';

  return (
    <div
      className="cust-banner-tower"
      style={{
        border: `2px solid ${accent}`,
        boxShadow: `0 8px 30px -4px ${accent}40`
      }}
    >
      {/* Media Layer */}
      <div className="cust-banner-media-container">
        {isVideo ? (
          <video
            src={getImageUrl(offer.media_filename)}
            autoPlay
            loop
            muted
            playsInline
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : isGifOrImg ? (
          <img
            src={getImageUrl(offer.media_filename)}
            alt={offer.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          /* Dynamic Product Slideshow Reel */
          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            {reelProducts.map((p, idx) => {
              const pImg = p.images?.[0] || p.image_filename;
              return (
                <div
                  key={p.uid || idx}
                  className={`cust-reel-slide ${idx === slideIndex ? 'active' : ''}`}
                >
                  {pImg ? (
                    <img
                      src={getImageUrl(pImg, 'medium')}
                      alt={`Design #${p.design_number}`}
                      className="cust-reel-img"
                    />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        background: 'linear-gradient(135deg, #1e293b, #0f172a)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '3rem'
                      }}
                    >
                      🖼️
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Top Overlay */}
      <div className="cust-banner-top-overlay">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', marginBottom: '0.35rem' }}>
          <span
            className="cust-offer-fire-badge"
            style={{
              background: `linear-gradient(135deg, ${accent}, #f97316)`,
              fontSize: '0.68rem',
              padding: '0.2rem 0.5rem'
            }}
          >
            🔥 {offer.badge_text || 'SPECIAL OFFER'}
          </span>
          <span style={{ fontSize: '0.65rem', color: 'var(--text-light)', fontWeight: 700, textTransform: 'uppercase' }}>
            {position === 'left' ? 'Featured' : 'Trending'}
          </span>
        </div>

        <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 900, color: '#fff', lineHeight: 1.25 }}>
          {offer.banner_headline || offer.title}
        </h4>
      </div>

      {/* Bottom Overlay */}
      <div className="cust-banner-bottom-overlay">
        {isDynamicSlideshow && activeSlideProduct && (
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.75)',
              backdropFilter: 'blur(8px)',
              borderRadius: 8,
              padding: '0.45rem 0.6rem',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              marginBottom: '0.2rem'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.35rem' }}>
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  color: '#38bdf8',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                #{activeSlideProduct.design_number} {activeSlideProduct.design_name ? `• ${activeSlideProduct.design_name}` : ''}
              </span>
              <span style={{ fontSize: '0.68rem', color: 'var(--text-light)', flexShrink: 0 }}>
                {activeSlideProduct.width_ft || 8}×{activeSlideProduct.height_ft || 4} ft
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.35rem', marginTop: '0.2rem' }}>
              {slideOriginalPrice > slideDiscountedPrice && (
                <span style={{ fontSize: '0.75rem', textDecoration: 'line-through', color: 'var(--text-light)' }}>
                  ₹{slideOriginalPrice.toFixed(0)}
                </span>
              )}
              <span style={{ fontSize: '1.05rem', fontWeight: 900, color: '#4ade80' }}>
                ₹{slideDiscountedPrice.toFixed(0)}
              </span>
              <span style={{ fontSize: '0.65rem', color: '#cbd5e1' }}>/ sheet</span>
            </div>
          </div>
        )}

        <p style={{ margin: 0, fontSize: '0.72rem', color: '#cbd5e1', lineHeight: 1.3 }}>
          {offer.banner_tagline || offer.description || 'Grab premium wall decor panels with exclusive limited-time savings!'}
        </p>

        {isDynamicSlideshow && activeSlideProduct ? (
          <button
            type="button"
            onClick={() => onSelectProduct && onSelectProduct(activeSlideProduct)}
            style={{
              width: '100%',
              padding: '0.45rem',
              borderRadius: 8,
              background: `linear-gradient(135deg, ${accent}, #ea580c)`,
              color: '#fff',
              border: 'none',
              fontWeight: 800,
              fontSize: '0.78rem',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.3rem'
            }}
          >
            <span>View Design</span>
            <span>➔</span>
          </button>
        ) : (
          <div
            style={{
              fontSize: '0.7rem',
              fontWeight: 800,
              color: '#38bdf8',
              textAlign: 'center',
              background: 'rgba(255, 255, 255, 0.08)',
              padding: '0.35rem',
              borderRadius: 6
            }}
          >
            ✦ Discounts applied at checkout
          </div>
        )}

        {/* Dynamic Slideshow Dots */}
        {isDynamicSlideshow && reelProducts.length > 1 && (
          <div className="cust-reel-dots">
            {reelProducts.slice(0, 8).map((_, idx) => (
              <span
                key={idx}
                className={`cust-reel-dot ${idx === slideIndex ? 'active' : ''}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Top Announcement Ticker ── */
function OfferAnnouncementTicker({ offers = [], onFilterDeals }) {
  if (!offers || offers.length === 0) return null;

  return (
    <div className="cust-offer-ticker">
      <span style={{ fontSize: '1rem' }}>⚡</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', overflow: 'hidden' }}>
        <span style={{ color: '#facc15', fontWeight: 800 }}>FESTIVE SAVINGS:</span>
        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {offers.map((o) => `${o.title} (${o.badge_text || 'Active Deal'})`).join('  •  ')}
        </span>
      </div>
      {onFilterDeals && (
        <button
          type="button"
          onClick={onFilterDeals}
          style={{
            background: 'rgba(255, 255, 255, 0.15)',
            color: '#fff',
            border: '1px solid rgba(255, 255, 255, 0.3)',
            padding: '0.15rem 0.55rem',
            borderRadius: 4,
            fontSize: '0.72rem',
            fontWeight: 800,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            marginLeft: 'auto'
          }}
        >
          View Deals 🔥
        </button>
      )}
    </div>
  );
}

/* ── Product Card with Inline Quantity Stepper and Multi-Photo Carousel ── */
function ProductCard({
  product,
  onSelect,
  onAddToCart,
  isAdded,
  isFirstCard,
  isInCart = false,
  cartQty = 0,
  onUpdateQuantity,
  onOpenCart,
  offers = []
}) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [sheetQty, setSheetQty] = useState(1);
  const timerRef = useRef(null);

  const rawImages =
    product.images && product.images.length > 0
      ? product.images
      : product.image_filename
        ? [product.image_filename]
        : [];
  const images = rawImages.filter(Boolean);

  const availablePcs = Number(product.available_pcs ?? 0);
  const isSoldOut = availablePcs <= 0;
  const maxQty = isSoldOut ? 0 : Math.max(1, availablePcs);
  const price = Number(product.selling_price_per_piece || 0);

  // Dynamic offer calculation based on active quantity
  const currentQuantity = isInCart ? cartQty : sheetQty;
  const offerCalc = calculateProductOffer(product, offers, currentQuantity);
  const effectivePrice = offerCalc.hasOffer ? offerCalc.discountedPrice : price;

  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const touchEndX = useRef(0);
  const touchEndY = useRef(0);
  const isSwiping = useRef(false);

  // Auto swipe on hover on desktop
  useEffect(() => {
    if (isHovered && images.length > 1) {
      timerRef.current = setInterval(() => {
        setActiveImageIndex((prev) => (prev + 1) % images.length);
      }, 1400);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      if (!isHovered) setActiveImageIndex(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isHovered, images.length]);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    touchEndX.current = e.touches[0].clientX;
    touchEndY.current = e.touches[0].clientY;
    isSwiping.current = false;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
    touchEndY.current = e.touches[0].clientY;
    const diffX = Math.abs(touchStartX.current - touchEndX.current);
    const diffY = Math.abs(touchStartY.current - touchEndY.current);
    if (diffX > 10 && diffX > diffY) {
      isSwiping.current = true;
    }
  };

  const handleTouchEnd = (e) => {
    const diffX = touchStartX.current - touchEndX.current;
    const diffY = touchStartY.current - touchEndY.current;
    // Check if horizontal swipe was intentional (at least 30px and predominantly horizontal)
    if (Math.abs(diffX) > 30 && Math.abs(diffX) > Math.abs(diffY)) {
      if (diffX > 0) {
        // Swiped Left -> show next photo
        if (images.length > 1) {
          setActiveImageIndex((prev) => (prev + 1) % images.length);
        }
      } else {
        // Swiped Right -> show prev photo
        if (images.length > 1) {
          setActiveImageIndex((prev) => (prev - 1 + images.length) % images.length);
        }
      }
    }
  };

  const handleCardImageClick = (e) => {
    if (isSwiping.current) {
      e.stopPropagation();
      return;
    }
    onSelect(product);
  };

  const handleQtyChange = (val) => {
    const parsed = parseInt(val, 10);
    let nextQty = 1;
    if (isNaN(parsed) || parsed < 1) {
      nextQty = 1;
    } else if (parsed > maxQty) {
      nextQty = maxQty;
    } else {
      nextQty = parsed;
    }

    if (isInCart) {
      if (onUpdateQuantity) onUpdateQuantity(product.uid, nextQty);
    } else {
      setSheetQty(nextQty);
    }
  };

  const handleAddClick = (e) => {
    e.stopPropagation();
    if (isSoldOut) return;
    if (isInCart) {
      if (onOpenCart) onOpenCart();
      return;
    }
    const itemToAdd = {
      ...product,
      original_price: price,
      selling_price_per_piece: effectivePrice,
      offer_uid: offerCalc.hasOffer ? offerCalc.offer?.uid : null,
      offer_badge: offerCalc.hasOffer ? offerCalc.badgeText : null,
      discount_amount: offerCalc.hasOffer ? offerCalc.discountPerPiece : 0
    };
    onAddToCart(itemToAdd, sheetQty);
  };

  const handleNext = (e) => {
    e.stopPropagation();
    if (images.length > 1) {
      setActiveImageIndex((prev) => (prev + 1) % images.length);
    }
  };

  const handlePrev = (e) => {
    e.stopPropagation();
    if (images.length > 1) {
      setActiveImageIndex((prev) => (prev - 1 + images.length) % images.length);
    }
  };

  return (
    <div
      className="cust-product-card"
      id={isFirstCard ? 'tour-first-product-card' : undefined}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Top Image Frame with touch swipe and auto/manual slide */}
      <div
        className="cust-card-image-box"
        onClick={handleCardImageClick}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {images.length > 0 ? (
          <div
            style={{
              display: 'flex',
              height: '100%',
              width: '100%',
              transform: `translateX(-${activeImageIndex * 100}%)`,
              transition: 'transform 0.45s cubic-bezier(0.25, 1, 0.5, 1)'
            }}
          >
            {images.map((imgName, idx) => (
              <div
                key={idx}
                style={{
                  minWidth: '100%',
                  height: '100%',
                  flexShrink: 0,
                  position: 'relative'
                }}
              >
                <img
                  src={getImageUrl(imgName, 'thumb')}
                  alt={`Design ${product.design_number} preview ${idx + 1}`}
                  loading="lazy"
                  decoding="async"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover'
                  }}
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src =
                      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="%23cbd5e1"><rect width="24" height="24" fill="%23f1f5f9"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-size="8" fill="%2394a3b8">No Image</text></svg>';
                  }}
                />
              </div>
            ))}
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              color: 'var(--text-light)'
            }}
          >
            <span style={{ fontSize: '2.8rem' }}>🖼️</span>
            <span style={{ fontSize: '0.8rem', marginTop: '0.35rem', fontWeight: 600 }}>
              No Image Available
            </span>
          </div>
        )}

        {/* Top-Left Design Number Tag */}
        <span
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            background: 'rgba(15, 23, 42, 0.9)',
            backdropFilter: 'blur(6px)',
            color: '#38bdf8',
            padding: '0.25rem 0.65rem',
            borderRadius: 6,
            fontSize: '0.78rem',
            fontWeight: 800,
            letterSpacing: '0.5px',
            boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
          }}
        >
          #{product.design_number}
        </span>

        {/* Top-Right Stock Status Badge */}
        <span
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            background: isSoldOut ? 'rgba(220, 38, 38, 0.95)' : 'rgba(16, 185, 129, 0.95)',
            backdropFilter: 'blur(6px)',
            color: '#fff',
            padding: '0.25rem 0.65rem',
            borderRadius: 6,
            fontSize: '0.75rem',
            fontWeight: 800,
            letterSpacing: '0.3px',
            boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.25rem'
          }}
        >
          {isSoldOut ? '🔥 SOLD OUT' : `✓ ${availablePcs} in stock`}
        </span>

        {/* Top-Left In-Cart Indicator Badge */}
        {isInCart && (
          <span
            style={{
              position: 'absolute',
              top: 40,
              left: 10,
              background: 'rgba(16, 185, 129, 0.95)',
              backdropFilter: 'blur(6px)',
              color: '#fff',
              padding: '0.22rem 0.6rem',
              borderRadius: 6,
              fontSize: '0.72rem',
              fontWeight: 800,
              boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.3rem',
              zIndex: 2
            }}
          >
            <span>🛒 {cartQty} in cart</span>
          </span>
        )}

        {/* Top-Left Offer Badge */}
        {offerCalc.hasOffer && offerCalc.badgeText && (
          <span
            className="cust-offer-fire-badge"
            style={{
              position: 'absolute',
              top: isInCart ? 72 : 40,
              left: 10,
              zIndex: 2,
              fontSize: '0.72rem',
              padding: '0.2rem 0.55rem'
            }}
          >
            🔥 {offerCalc.badgeText}
          </span>
        )}

        {/* Multi-Image Horizontal Slide Arrows */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              style={{
                position: 'absolute',
                left: 6,
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'rgba(15, 23, 42, 0.8)',
                color: '#fff',
                border: 'none',
                width: 30,
                height: 30,
                borderRadius: '50%',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1rem',
                boxShadow: '0 2px 6px rgba(0,0,0,0.3)'
              }}
              title="Previous photo"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={handleNext}
              style={{
                position: 'absolute',
                right: 6,
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'rgba(15, 23, 42, 0.8)',
                color: '#fff',
                border: 'none',
                width: 30,
                height: 30,
                borderRadius: '50%',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1rem',
                boxShadow: '0 2px 6px rgba(0,0,0,0.3)'
              }}
              title="Next photo"
            >
              ›
            </button>

            {/* Multi-photo indicator dots positioned above bottom badges */}
            <div
              style={{
                position: 'absolute',
                bottom: 34,
                left: 0,
                right: 0,
                display: 'flex',
                justifyContent: 'center',
                gap: 5,
                zIndex: 2
              }}
            >
              {images.map((_, idx) => (
                <span
                  key={idx}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIndex(idx);
                  }}
                  style={{
                    width: activeImageIndex === idx ? 16 : 6,
                    height: 6,
                    borderRadius: 3,
                    background: activeImageIndex === idx ? '#38bdf8' : 'rgba(255,255,255,0.65)',
                    transition: 'all 0.3s ease',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.4)',
                    cursor: 'pointer'
                  }}
                />
              ))}
            </div>
          </>
        )}

        {/* Bottom-Left Size & Thickness Badge inside photo */}
        <span
          style={{
            position: 'absolute',
            bottom: 8,
            left: 10,
            background: 'rgba(15, 23, 42, 0.88)',
            backdropFilter: 'blur(6px)',
            color: '#fff',
            padding: '0.22rem 0.55rem',
            borderRadius: 6,
            fontSize: '0.75rem',
            fontWeight: 800,
            letterSpacing: '0.3px',
            boxShadow: '0 2px 6px rgba(0,0,0,0.35)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem',
            zIndex: 2
          }}
        >
          <span>📐</span>
          <span>{product.width_ft || 8}×{product.height_ft || 4} ft</span>
          <span style={{ color: '#38bdf8' }}>•</span>
          <span style={{ color: '#38bdf8' }}>{product.thickness_mm || 6} mm</span>
        </span>

        {/* Bottom-Right Rating Stars inside the photo frame */}
        <div
          style={{
            position: 'absolute',
            bottom: 8,
            right: 10,
            background: 'rgba(15, 23, 42, 0.85)',
            backdropFilter: 'blur(6px)',
            padding: '0.22rem 0.55rem',
            borderRadius: 6,
            boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
            display: 'flex',
            alignItems: 'center',
            zIndex: 2
          }}
        >
          <StarRating rating={product.avg_rating} totalCount={product.review_count} size="0.75rem" />
        </div>
      </div>

      {/* Card Content: Full Product Details */}
      <div style={{ padding: '0.75rem 0.95rem', display: 'flex', flexDirection: 'column', gap: '0.55rem', flex: 1 }}>
        {/* Product & Design Identity */}
        <div
          onClick={() => onSelect(product)}
          style={{ cursor: 'pointer' }}
          title="Click to view full specifications & photos"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.15rem' }}>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 800,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}
            >
              {product.product_name || 'Wall Panel'}
            </span>
            {product.design_code && (
              <span
                style={{
                  fontSize: '0.68rem',
                  background: 'var(--bg-card-subtle)',
                  color: 'var(--text-secondary)',
                  padding: '0.1rem 0.4rem',
                  borderRadius: 4,
                  fontWeight: 700
                }}
              >
                {product.design_code}
              </span>
            )}
          </div>

          <h3
            style={{
              margin: 0,
              fontSize: '1.02rem',
              fontWeight: 800,
              color: 'var(--text-heading)',
              lineHeight: 1.3,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {product.design_name || `Design #${product.design_number}`}
          </h3>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.35rem',
              fontSize: '0.75rem',
              color: 'var(--text-muted)',
              marginTop: '0.2rem'
            }}
          >
            <span style={{ fontWeight: 700, color: 'var(--text-heading)' }}>#{product.design_number}</span>
            <span>•</span>
            <span>{product.width_ft || 8}×{product.height_ft || 4} ft</span>
            <span>•</span>
            <span>{product.thickness_mm || 6} mm</span>
            {product.color_tone && (
              <>
                <span>•</span>
                <span style={{ color: '#0284c7', fontWeight: 600 }}>{product.color_tone}</span>
              </>
            )}
          </div>
        </div>

        {/* Pricing & Offer Details */}
        <div
          style={{
            background: 'var(--bg-card-subtle)',
            border: '1px solid #e2e8f0',
            borderRadius: 8,
            padding: '0.5rem 0.75rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div>
            <span style={{ fontSize: '0.66rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', textTransform: 'uppercase' }}>
              Rate / Sheet
            </span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.35rem' }}>
              {offerCalc.hasOffer && (
                <span style={{ fontSize: '0.82rem', color: 'var(--text-light)', textDecoration: 'line-through', fontWeight: 600 }}>
                  ₹{price.toFixed(2)}
                </span>
              )}
              <div
                style={{
                  fontSize: '1.18rem',
                  fontWeight: 900,
                  color: offerCalc.hasOffer ? '#dc2626' : '#0f172a',
                  lineHeight: 1.1
                }}
              >
                ₹{effectivePrice.toFixed(2)}
              </div>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            {offerCalc.hasOffer && offerCalc.discountPercent > 0 ? (
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  color: '#16a34a',
                  background: '#dcfce7',
                  border: '1px solid #bbf7d0',
                  padding: '0.2rem 0.5rem',
                  borderRadius: 6,
                  display: 'inline-block'
                }}
              >
                Save ₹{offerCalc.discountPerPiece.toFixed(0)} ({offerCalc.discountPercent}%)
              </span>
            ) : (
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                Incl. taxes
              </span>
            )}
            {offerCalc.upcomingTier && (
              <span style={{ fontSize: '0.64rem', color: '#ea580c', fontWeight: 700, display: 'block', marginTop: '2px' }}>
                Buy {offerCalc.upcomingTier.min_qty}+ for {offerCalc.upcomingTier.discount_text}
              </span>
            )}
          </div>
        </div>

        {/* Action Row: Stepper + Add to Cart Button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: 'auto' }}>
          {/* Quantity Stepper */}
          <div
            className="cust-qty-stepper-box"
            id={isFirstCard ? 'tour-first-qty-stepper' : undefined}
            style={{ margin: 0, flexShrink: 0 }}
          >
            <button
              type="button"
              className="cust-qty-btn"
              disabled={isSoldOut || (isInCart ? cartQty <= 1 : sheetQty <= 1)}
              onClick={() => handleQtyChange((isInCart ? cartQty : sheetQty) - 1)}
              title="Decrease quantity"
            >
              −
            </button>
            <input
              type="number"
              min="1"
              max={maxQty}
              disabled={isSoldOut}
              className="cust-qty-input"
              value={isSoldOut ? 0 : (isInCart ? cartQty : sheetQty)}
              onChange={(e) => handleQtyChange(e.target.value)}
            />
            <button
              type="button"
              className="cust-qty-btn"
              disabled={isSoldOut || (isInCart ? cartQty >= maxQty : sheetQty >= maxQty)}
              onClick={() => handleQtyChange((isInCart ? cartQty : sheetQty) + 1)}
              title="Increase quantity"
            >
              +
            </button>
          </div>

          {/* Add to Cart / View Cart Button */}
          <button
            type="button"
            id={isFirstCard ? 'tour-first-add-btn' : undefined}
            disabled={isSoldOut}
            onClick={handleAddClick}
            style={{
              flex: 1,
              padding: '0.55rem 0.65rem',
              borderRadius: 8,
              background: isSoldOut
                ? '#94a3b8'
                : isInCart
                  ? 'linear-gradient(135deg, #10b981, #059669)'
                  : isAdded
                    ? '#16a34a'
                    : 'linear-gradient(135deg, #2563eb, #1d4ed8)',
              color: '#fff',
              border: 'none',
              fontWeight: 800,
              fontSize: '0.82rem',
              cursor: isSoldOut ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.35rem',
              boxShadow: isSoldOut
                ? 'none'
                : isInCart
                  ? '0 2px 8px rgba(16,185,129,0.35)'
                  : '0 2px 6px rgba(37,99,235,0.25)',
              transition: 'all 0.2s ease',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
            title={isSoldOut ? 'Out of stock' : isInCart ? 'Already in cart. Click to view cart.' : 'Add to cart'}
          >
            {isSoldOut
              ? '🚫 Sold Out'
              : isInCart
                ? `✓ In Cart (${cartQty})`
                : isAdded
                  ? '✓ Added!'
                  : `🛒 Add • ₹${(effectivePrice * (isInCart ? cartQty : sheetQty)).toFixed(0)}`}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Product Details Modal Component (Gallery, Qty, Add to Cart & Reviews) ── */
function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
  currentUser,
  onReviewUpdated,
  onBuyNow,
  cartItem,
  onUpdateQuantity,
  onOpenCart,
  offers = []
}) {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(cartItem?.quantity || 1);
  const [activeTab, setActiveTab] = useState('details');
  const [reviewsData, setReviewsData] = useState({ reviews: [], averageRating: '0.0', totalReviews: 0 });
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [isAddedToast, setIsAddedToast] = useState(false);

  const isInCart = Boolean(cartItem);
  const cartQty = cartItem ? (cartItem.quantity || 1) : 0;

  useEffect(() => {
    if (cartItem?.quantity) {
      setQuantity(cartItem.quantity);
    }
  }, [cartItem?.quantity]);

  // Review Form state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [ratingInput, setRatingInput] = useState(5);
  const [reviewTitleInput, setReviewTitleInput] = useState('');
  const [reviewCommentInput, setReviewCommentInput] = useState('');
  const [reviewerNameInput, setReviewerNameInput] = useState(
    currentUser?.first_name ? `${currentUser.first_name} ${currentUser.last_name || ''}`.trim() : ''
  );
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState(null);
  const [reviewSuccess, setReviewSuccess] = useState(false);

  const rawImages =
    product.images && product.images.length > 0
      ? product.images
      : product.image_filename
        ? [product.image_filename]
        : [];
  const images = rawImages.filter(Boolean);

  const availablePcs = Number(product.available_pcs ?? 0);
  const isSoldOut = availablePcs <= 0;
  const maxAllowedQty = isSoldOut ? 0 : Math.max(1, availablePcs);

  const reviewsSectionRef = useRef(null);

  const scrollToReviews = (e) => {
    if (e) e.preventDefault();
    if (reviewsSectionRef.current) {
      reviewsSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Prevent background page scrolling when modal is open
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  const [zoomLevel, setZoomLevel] = useState(1);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const [isHoveringImage, setIsHoveringImage] = useState(false);
  const [isFullscreenZoom, setIsFullscreenZoom] = useState(false);
  const previewContainerRef = useRef(null);
  const lightboxContainerRef = useRef(null);

  const zoomLevelRef = useRef(zoomLevel);
  zoomLevelRef.current = zoomLevel;
  const zoomPosRef = useRef(zoomPos);
  zoomPosRef.current = zoomPos;

  const handleImageMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomPos({ x, y });
  };

  const handleToggleZoom = () => {
    setZoomLevel((prev) => (prev > 1 ? 1 : 2.5));
  };

  const handleZoomIn = (e) => {
    if (e) e.stopPropagation();
    setZoomLevel((prev) => Math.min(4.5, Number((prev + 0.5).toFixed(1))));
  };

  const handleZoomOut = (e) => {
    if (e) e.stopPropagation();
    setZoomLevel((prev) => Math.max(1, Number((prev - 0.5).toFixed(1))));
  };

  const handleResetZoom = (e) => {
    if (e) e.stopPropagation();
    setZoomLevel(1);
    setZoomPos({ x: 50, y: 50 });
  };

  // Setup active non-passive touch & wheel gesture handling for pinch-zoom and pan
  useEffect(() => {
    const bindPinchAndPan = (el) => {
      if (!el) return () => { };

      let initialPinchDist = 0;
      let initialPinchScale = 1;
      let isPinching = false;
      let lastTouch = { x: 0, y: 0 };
      let lastTap = 0;
      let touchStartX = 0;
      let touchEndX = 0;

      const getDist = (e) => {
        if (e.touches.length < 2) return 0;
        return Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      };

      const getMid = (e) => {
        const rect = el.getBoundingClientRect();
        if (e.touches.length < 2) return { x: 50, y: 50 };
        const clientX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const clientY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        return {
          x: Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100)),
          y: Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100))
        };
      };

      const onTouchStart = (e) => {
        const now = Date.now();
        if (e.touches.length === 1 && now - lastTap < 300) {
          e.preventDefault();
          const rect = el.getBoundingClientRect();
          const x = Math.max(0, Math.min(100, ((e.touches[0].clientX - rect.left) / rect.width) * 100));
          const y = Math.max(0, Math.min(100, ((e.touches[0].clientY - rect.top) / rect.height) * 100));
          setZoomPos({ x, y });
          setZoomLevel((prev) => (prev > 1 ? 1 : 2.5));
          lastTap = 0;
          return;
        }

        if (e.touches.length === 1) {
          lastTap = now;
          touchStartX = e.touches[0].clientX;
          touchEndX = e.touches[0].clientX;
          lastTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        } else if (e.touches.length === 2) {
          e.preventDefault();
          isPinching = true;
          initialPinchDist = getDist(e);
          initialPinchScale = zoomLevelRef.current;
          setZoomPos(getMid(e));
        }
      };

      const onTouchMove = (e) => {
        if (e.touches.length === 2 && isPinching) {
          e.preventDefault();
          const dist = getDist(e);
          if (initialPinchDist > 0) {
            const factor = dist / initialPinchDist;
            const newZoom = Math.min(4.5, Math.max(1.0, initialPinchScale * factor));
            setZoomLevel(Number(newZoom.toFixed(2)));
            setZoomPos(getMid(e));
          }
        } else if (e.touches.length === 1) {
          touchEndX = e.touches[0].clientX;
          if (zoomLevelRef.current > 1.05) {
            e.preventDefault();
            const deltaX = e.touches[0].clientX - lastTouch.x;
            const deltaY = e.touches[0].clientY - lastTouch.y;
            lastTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            setZoomPos((prev) => ({
              x: Math.max(0, Math.min(100, prev.x - (deltaX / (zoomLevelRef.current * 1.3)))),
              y: Math.max(0, Math.min(100, prev.y - (deltaY / (zoomLevelRef.current * 1.3))))
            }));
          }
        }
      };

      const onTouchEnd = (e) => {
        if (e.touches.length < 2) {
          isPinching = false;
          if (zoomLevelRef.current < 1.05) {
            setZoomLevel(1);
            setZoomPos({ x: 50, y: 50 });
          }
        }
        if (e.touches.length === 0 && zoomLevelRef.current <= 1.05) {
          const diff = touchStartX - touchEndX;
          if (Math.abs(diff) > 40 && images.length > 1) {
            if (diff > 0) {
              setSelectedImageIndex((prev) => (prev + 1) % images.length);
            } else {
              setSelectedImageIndex((prev) => (prev - 1 + images.length) % images.length);
            }
          }
        }
      };

      const onWheel = (e) => {
        e.preventDefault();
        const rect = el.getBoundingClientRect();
        const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
        const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
        setZoomPos({ x, y });
        const delta = -e.deltaY * 0.003;
        setZoomLevel((prev) => Math.min(4.5, Math.max(1.0, Number((prev + delta).toFixed(2)))));
      };

      el.addEventListener('touchstart', onTouchStart, { passive: false });
      el.addEventListener('touchmove', onTouchMove, { passive: false });
      el.addEventListener('touchend', onTouchEnd, { passive: false });
      el.addEventListener('wheel', onWheel, { passive: false });

      return () => {
        el.removeEventListener('touchstart', onTouchStart);
        el.removeEventListener('touchmove', onTouchMove);
        el.removeEventListener('touchend', onTouchEnd);
        el.removeEventListener('wheel', onWheel);
      };
    };

    const cleanupPreview = bindPinchAndPan(previewContainerRef.current);
    const cleanupLightbox = bindPinchAndPan(lightboxContainerRef.current);

    return () => {
      cleanupPreview();
      cleanupLightbox();
    };
  }, [images.length, isFullscreenZoom]);


  useEffect(() => {
    fetchReviews();
  }, [product.uid]);

  async function fetchReviews() {
    setLoadingReviews(true);
    try {
      const res = await request(`/orders/feedback/${product.uid}`);
      if (res && res.data) {
        setReviewsData(res.data);
      }
    } catch (e) {
      console.warn('Failed to load reviews:', e.message);
    } finally {
      setLoadingReviews(false);
    }
  }

  const handleQtyChange = (val) => {
    const parsed = parseInt(val, 10);
    let nextQty = 1;
    if (isNaN(parsed) || parsed < 1) {
      nextQty = 1;
    } else if (parsed > maxAllowedQty) {
      nextQty = maxAllowedQty;
    } else {
      nextQty = parsed;
    }
    setQuantity(nextQty);

    if (isInCart && onUpdateQuantity) {
      onUpdateQuantity(product.uid, nextQty);
    }
  };

  const price = Number(product.selling_price_per_piece || 0);
  const offerCalc = calculateProductOffer(product, offers, quantity);
  const effectivePrice = offerCalc.hasOffer ? offerCalc.discountedPrice : price;
  const subtotal = effectivePrice * quantity;

  const handleAddWithQty = () => {
    if (isSoldOut) return;
    if (isInCart) {
      if (onOpenCart) onOpenCart();
      return;
    }
    const itemToAdd = {
      ...product,
      original_price: price,
      selling_price_per_piece: effectivePrice,
      offer_uid: offerCalc.hasOffer ? offerCalc.offer?.uid : null,
      offer_badge: offerCalc.hasOffer ? offerCalc.badgeText : null,
      discount_amount: offerCalc.hasOffer ? offerCalc.discountPerPiece : 0
    };
    onAddToCart(itemToAdd, quantity);
    setIsAddedToast(true);
    setTimeout(() => setIsAddedToast(false), 2000);
  };

  const handleDirectBuy = () => {
    if (isSoldOut) return;
    if (!isInCart) {
      const itemToAdd = {
        ...product,
        original_price: price,
        selling_price_per_piece: effectivePrice,
        offer_uid: offerCalc.hasOffer ? offerCalc.offer?.uid : null,
        offer_badge: offerCalc.hasOffer ? offerCalc.badgeText : null,
        discount_amount: offerCalc.hasOffer ? offerCalc.discountPerPiece : 0
      };
      onAddToCart(itemToAdd, quantity);
    }
    onClose();
    if (onBuyNow) onBuyNow();
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!ratingInput) {
      setReviewError('Please select a star rating.');
      return;
    }
    setSubmittingReview(true);
    setReviewError(null);

    try {
      await request('/orders/feedback', {
        method: 'POST',
        body: {
          stockUid: product.uid,
          userUid: currentUser?.uid || null,
          reviewerName: reviewerNameInput.trim() || 'Verified Customer',
          rating: ratingInput,
          reviewTitle: reviewTitleInput.trim() || null,
          comment: reviewCommentInput.trim() || null,
          orderUid: 'DIRECT_CATALOG_REVIEW'
        }
      });

      setReviewSuccess(true);
      setShowReviewForm(false);
      setReviewTitleInput('');
      setReviewCommentInput('');
      await fetchReviews();
      if (onReviewUpdated) onReviewUpdated();
      setTimeout(() => setReviewSuccess(false), 4000);
    } catch (err) {
      setReviewError(err.message || 'Failed to submit review. Please try again.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.8)',
        backdropFilter: 'blur(8px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0.75rem',
        animation: 'fadeIn 0.2s ease-out',
        overscrollBehavior: 'contain'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="cust-modal-box"
        style={{
          background: 'var(--bg-card)',
          borderRadius: 18,
          maxWidth: 960,
          width: '100%',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          overflow: 'hidden',
          position: 'relative'
        }}
      >
        {/* Modal Top Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1rem 1.25rem',
            borderBottom: '1px solid #e2e8f0',
            background: 'var(--bg-card-subtle)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <span
              style={{
                background: 'var(--nav-bg)',
                color: '#38bdf8',
                padding: '0.3rem 0.65rem',
                borderRadius: 6,
                fontSize: '0.82rem',
                fontWeight: 800,
                letterSpacing: '0.5px'
              }}
            >
              #{product.design_number}
            </span>
            <div>
              <span
                style={{
                  fontSize: '0.72rem',
                  color: 'var(--text-muted)',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  display: 'block',
                  lineHeight: 1.1
                }}
              >
                {product.product_name || 'Wall Panel'}
              </span>
              <h2 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-heading)', fontWeight: 900, lineHeight: 1.25 }}>
                {product.design_name || `Design #${product.design_number}`}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'var(--bg-card-subtle)',
              border: '1.5px solid #cbd5e1',
              width: 36,
              height: 36,
              borderRadius: '50%',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 900,
              color: 'var(--text-heading)',
              fontSize: '1.1rem',
              transition: 'all 0.15s ease'
            }}
            title="Cancel & Close (Esc)"
          >
            ✕
          </button>
        </div>

        {/* Modal Body Container with Scroll */}
        <div style={{ overflowY: 'auto', flex: 1, padding: '1.25rem', overscrollBehavior: 'contain' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '1.5rem',
              alignItems: 'start'
            }}
          >
            {/* Left: Gallery with Zoom Options */}
            <div>
              <div
                ref={previewContainerRef}
                style={{
                  position: 'relative',
                  height: 330,
                  background: 'var(--nav-bg)',
                  borderRadius: 14,
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  touchAction: 'none',
                  cursor: zoomLevel > 1 ? 'grab' : 'zoom-in',
                  userSelect: 'none',
                  WebkitUserSelect: 'none'
                }}
                onMouseMove={handleImageMouseMove}
                onMouseEnter={() => setIsHoveringImage(true)}
                onMouseLeave={() => {
                  setIsHoveringImage(false);
                  if (zoomLevel === 1) setZoomPos({ x: 50, y: 50 });
                }}
                onDoubleClick={handleToggleZoom}
                title="Pinch or double-tap to zoom, drag to pan"
              >
                {/* Floating Hint & Zoom Status Badges */}
                <div
                  style={{
                    position: 'absolute',
                    bottom: 10,
                    left: 10,
                    background: 'rgba(15, 23, 42, 0.75)',
                    backdropFilter: 'blur(4px)',
                    color: 'var(--text-light)',
                    padding: '0.2rem 0.5rem',
                    borderRadius: 6,
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    pointerEvents: 'none',
                    zIndex: 3
                  }}
                >
                  📱 Pinch to Zoom • Drag to Pan
                </div>

                {zoomLevel > 1.05 && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 10,
                      right: 10,
                      background: 'rgba(15, 23, 42, 0.88)',
                      backdropFilter: 'blur(6px)',
                      color: '#38bdf8',
                      padding: '0.25rem 0.6rem',
                      borderRadius: 8,
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      zIndex: 4,
                      boxShadow: '0 2px 8px rgba(0,0,0,0.4)'
                    }}
                  >
                    <span>🔍 {zoomLevel.toFixed(1)}x</span>
                    <button
                      type="button"
                      onClick={handleResetZoom}
                      style={{
                        background: '#38bdf8',
                        color: 'var(--text-heading)',
                        border: 'none',
                        borderRadius: 4,
                        padding: '0.15rem 0.45rem',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        cursor: 'pointer'
                      }}
                      title="Reset Zoom to 1x"
                    >
                      Reset 1x
                    </button>
                  </div>
                )}
                {images.length > 0 ? (
                  <img
                    src={getImageUrl(images[selectedImageIndex], 'medium')}
                    alt={`Design ${product.design_number} high resolution view`}
                    decoding="async"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      transform: isHoveringImage && zoomLevel === 1 ? 'scale(1.7)' : `scale(${zoomLevel})`,
                      transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                      transition: isHoveringImage && zoomLevel === 1 ? 'transform 0.1s ease-out' : 'transform 0.2s ease-out',
                      pointerEvents: 'none'
                    }}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src =
                        'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="%2364748b"><rect width="24" height="24" fill="%230f172a"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-size="6" fill="%2394a3b8">Image Unavailable</text></svg>';
                    }}
                  />
                ) : (
                  <div style={{ color: 'var(--text-light)', textAlign: 'center' }}>
                    <span style={{ fontSize: '3rem' }}>🖼️</span>
                    <div>No Image Available</div>
                  </div>
                )}

                {/* Top-Left Interactive Zoom Toolbar */}
                <div
                  style={{
                    position: 'absolute',
                    top: 10,
                    left: 10,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    background: 'rgba(15, 23, 42, 0.85)',
                    backdropFilter: 'blur(6px)',
                    padding: '0.25rem 0.4rem',
                    borderRadius: 8,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                    zIndex: 4
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={handleZoomIn}
                    disabled={zoomLevel >= 3.5}
                    style={{
                      background: 'rgba(255, 255, 255, 0.15)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 4,
                      width: 26,
                      height: 26,
                      cursor: zoomLevel >= 3.5 ? 'not-allowed' : 'pointer',
                      fontSize: '0.85rem',
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    title="Zoom In"
                  >
                    +
                  </button>

                  <button
                    type="button"
                    onClick={handleZoomOut}
                    disabled={zoomLevel <= 1}
                    style={{
                      background: 'rgba(255, 255, 255, 0.15)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 4,
                      width: 26,
                      height: 26,
                      cursor: zoomLevel <= 1 ? 'not-allowed' : 'pointer',
                      fontSize: '0.85rem',
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    title="Zoom Out"
                  >
                    −
                  </button>

                  {zoomLevel > 1 && (
                    <button
                      type="button"
                      onClick={handleResetZoom}
                      style={{
                        background: '#38bdf8',
                        color: 'var(--text-heading)',
                        border: 'none',
                        borderRadius: 4,
                        padding: '0.15rem 0.45rem',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.2rem'
                      }}
                      title="Reset Zoom to 1x"
                    >
                      <span>🔄</span>
                      <span>{zoomLevel.toFixed(1)}x</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsFullscreenZoom(true)}
                    style={{
                      background: 'rgba(255, 255, 255, 0.15)',
                      color: '#38bdf8',
                      border: 'none',
                      borderRadius: 4,
                      width: 26,
                      height: 26,
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    title="Open Fullscreen Lightbox Zoom"
                  >
                    ⛶
                  </button>
                </div>

                {/* Top-Right Stock Badge */}
                <span
                  style={{
                    position: 'absolute',
                    top: 10,
                    right: 10,
                    background: isSoldOut ? '#dc2626' : '#16a34a',
                    color: '#fff',
                    padding: '0.25rem 0.75rem',
                    borderRadius: 20,
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    zIndex: 3
                  }}
                >
                  {isSoldOut ? '🔥 SOLD OUT' : `✓ ${availablePcs} IN STOCK`}
                </span>
              </div>

              {/* Thumbnails */}
              {images.length > 1 && (
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', overflowX: 'auto', paddingBottom: '0.25rem' }}>
                  {images.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedImageIndex(idx)}
                      style={{
                        width: 58,
                        height: 58,
                        flexShrink: 0,
                        borderRadius: 8,
                        overflow: 'hidden',
                        border: selectedImageIndex === idx ? '2.5px solid #2563eb' : '1.5px solid #cbd5e1',
                        padding: 0,
                        background: 'var(--bg-card-subtle)',
                        cursor: 'pointer',
                        opacity: selectedImageIndex === idx ? 1 : 0.65
                      }}
                    >
                      <img
                        src={getImageUrl(img, 'icon')}
                        alt={`Thumbnail ${idx + 1}`}
                        loading="lazy"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Specs & Qty */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <div
                  onClick={scrollToReviews}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem', cursor: 'pointer' }}
                  title="Click to see customer reviews"
                >
                  <StarRating
                    rating={reviewsData.averageRating}
                    totalCount={reviewsData.totalReviews}
                    size="1rem"
                  />
                  <button
                    type="button"
                    onClick={scrollToReviews}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#2563eb',
                      fontSize: '0.84rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      textDecoration: 'underline'
                    }}
                  >
                    Reviews ({reviewsData.totalReviews}) ▾
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.65rem' }}>
                  {offerCalc.hasOffer && (
                    <span style={{ fontSize: '1.25rem', color: 'var(--text-light)', textDecoration: 'line-through', fontWeight: 600 }}>
                      ₹{price.toFixed(2)}
                    </span>
                  )}
                  <span style={{ fontSize: '1.85rem', fontWeight: 900, color: offerCalc.hasOffer ? '#dc2626' : '#0f172a' }}>
                    ₹{effectivePrice.toFixed(2)}
                  </span>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>per sheet (incl. taxes)</span>
                  {offerCalc.badgeText && (
                    <span className="cust-offer-fire-badge" style={{ fontSize: '0.72rem', padding: '0.2rem 0.6rem' }}>
                      🔥 {offerCalc.badgeText}
                    </span>
                  )}
                </div>
                {offerCalc.hasOffer && (
                  <div style={{ fontSize: '0.82rem', color: '#16a34a', fontWeight: 700, marginTop: '0.2rem' }}>
                    🎉 Special Offer: You save ₹{(offerCalc.discountPerPiece * quantity).toFixed(2)} ({offerCalc.discountPercent}% OFF)!
                  </div>
                )}
                {offerCalc.upcomingTier && (
                  <div style={{ fontSize: '0.78rem', color: '#ea580c', fontWeight: 700, marginTop: '0.35rem', background: '#fff7ed', padding: '0.35rem 0.65rem', borderRadius: 6, border: '1px solid #ffedd5' }}>
                    💡 Tip: Increase quantity to {offerCalc.upcomingTier.min_qty}+ to unlock {offerCalc.upcomingTier.discount_text}!
                  </div>
                )}
              </div>

              {/* Specifications Card */}
              <div style={{ background: 'var(--bg-card-subtle)', border: '1px solid #e2e8f0', borderRadius: 10, padding: '0.85rem 1rem' }}>
                <h4 style={{ margin: '0 0 0.65rem', fontSize: '0.88rem', color: 'var(--text-heading)', fontWeight: 800 }}>
                  📐 Complete Product Specifications
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem', fontSize: '0.82rem' }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem', fontWeight: 600 }}>Product Category:</span>
                    <strong style={{ color: 'var(--text-heading)' }}>{product.product_name || 'Wall Panel'}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem', fontWeight: 600 }}>Design Name:</span>
                    <strong style={{ color: 'var(--text-heading)' }}>{product.design_name || `Design #${product.design_number}`}</strong>
                  </div>
                  {product.design_code && (
                    <div>
                      <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem', fontWeight: 600 }}>Design Code:</span>
                      <strong style={{ color: 'var(--text-heading)' }}>{product.design_code}</strong>
                    </div>
                  )}
                  {product.color_tone && (
                    <div>
                      <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem', fontWeight: 600 }}>Color Tone / Finish:</span>
                      <strong style={{ color: '#0284c7' }}>{product.color_tone}</strong>
                    </div>
                  )}
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem', fontWeight: 600 }}>Dimensions:</span>
                    <strong style={{ color: 'var(--text-heading)' }}>{product.width_ft || 8} × {product.height_ft || 4} ft</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem', fontWeight: 600 }}>Thickness:</span>
                    <strong style={{ color: 'var(--text-heading)' }}>{product.thickness_mm || 6} mm</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem', fontWeight: 600 }}>Available Stock:</span>
                    <strong style={{ color: isSoldOut ? '#dc2626' : '#16a34a' }}>{availablePcs} pcs</strong>
                  </div>
                </div>
              </div>

              {/* Quantity Stepper & Buttons */}
              <div style={{ background: 'var(--bg-card)', border: '1px solid #e2e8f0', borderRadius: 12, padding: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                    Sheets Quantity:
                  </label>

                  <div className="cust-qty-stepper-box">
                    <button
                      type="button"
                      className="cust-qty-btn"
                      disabled={isSoldOut || quantity <= 1}
                      onClick={() => handleQtyChange(quantity - 1)}
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min="1"
                      max={maxAllowedQty}
                      disabled={isSoldOut}
                      className="cust-qty-input"
                      value={isSoldOut ? 0 : quantity}
                      onChange={(e) => handleQtyChange(e.target.value)}
                    />
                    <button
                      type="button"
                      className="cust-qty-btn"
                      disabled={isSoldOut || quantity >= maxAllowedQty}
                      onClick={() => handleQtyChange(quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                </div>

                {!isSoldOut && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', fontSize: '0.88rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Order Subtotal:</span>
                    <strong style={{ color: 'var(--text-heading)' }}>₹{subtotal.toFixed(2)}</strong>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                  <button
                    type="button"
                    disabled={isSoldOut}
                    onClick={handleAddWithQty}
                    style={{
                      padding: '0.75rem',
                      borderRadius: 8,
                      background: isSoldOut
                        ? '#94a3b8'
                        : isInCart
                          ? 'linear-gradient(135deg, #10b981, #059669)'
                          : isAddedToast
                            ? '#16a34a'
                            : '#0f172a',
                      color: '#fff',
                      border: 'none',
                      fontWeight: 800,
                      fontSize: '0.88rem',
                      cursor: isSoldOut ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.35rem',
                      boxShadow: isInCart ? '0 2px 8px rgba(16,185,129,0.35)' : 'none',
                      transition: 'all 0.2s ease'
                    }}
                    title={isInCart ? 'Already in cart. Click to view cart.' : 'Add to cart'}
                  >
                    {isSoldOut
                      ? 'Sold Out'
                      : isInCart
                        ? `✓ In Cart (${cartQty} pcs) • View Cart`
                        : isAddedToast
                          ? '✓ Added'
                          : `🛒 Add ${quantity} to Cart`}
                  </button>

                  <button
                    type="button"
                    disabled={isSoldOut}
                    onClick={handleDirectBuy}
                    style={{
                      padding: '0.75rem',
                      borderRadius: 8,
                      background: isSoldOut ? '#cbd5e1' : 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                      color: '#fff',
                      border: 'none',
                      fontWeight: 800,
                      fontSize: '0.88rem',
                      cursor: isSoldOut ? 'not-allowed' : 'pointer'
                    }}
                  >
                    ⚡ Buy Now
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Reviews section */}
          <div
            ref={reviewsSectionRef}
            id="product-reviews-section"
            style={{ marginTop: '1.75rem', borderTop: '1px solid #e2e8f0', paddingTop: '1.25rem' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h4 style={{ margin: 0, color: 'var(--text-heading)', fontSize: '1rem' }}>
                ⭐ Verified Reviews ({reviewsData.totalReviews})
              </h4>
              <button
                type="button"
                onClick={() => setShowReviewForm((prev) => !prev)}
                style={{
                  padding: '0.45rem 0.85rem',
                  borderRadius: 6,
                  background: 'var(--nav-bg)',
                  color: '#fff',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer'
                }}
              >
                {showReviewForm ? 'Cancel' : '✍️ Write Review'}
              </button>
            </div>

            {reviewSuccess && (
              <div style={{ background: '#ecfdf5', color: '#047857', padding: '0.65rem', borderRadius: 6, marginBottom: '1rem', fontSize: '0.85rem', fontWeight: 600 }}>
                ✓ Thank you! Your review has been posted.
              </div>
            )}

            {showReviewForm && (
              <form onSubmit={handleSubmitReview} style={{ background: 'var(--bg-card-subtle)', padding: '1rem', borderRadius: 10, marginBottom: '1rem', border: '1px solid #e2e8f0' }}>
                <div style={{ marginBottom: '0.75rem' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>Rating</label>
                  <StarRatingPicker value={ratingInput} onChange={setRatingInput} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <input
                    type="text"
                    required
                    placeholder="Your Name"
                    value={reviewerNameInput}
                    onChange={(e) => setReviewerNameInput(e.target.value)}
                    style={{ padding: '0.5rem', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                  <input
                    type="text"
                    placeholder="Review Title"
                    value={reviewTitleInput}
                    onChange={(e) => setReviewTitleInput(e.target.value)}
                    style={{ padding: '0.5rem', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
                <textarea
                  rows="2"
                  required
                  placeholder="Share feedback on finish and quality..."
                  value={reviewCommentInput}
                  onChange={(e) => setReviewCommentInput(e.target.value)}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: '0.85rem', marginBottom: '0.75rem' }}
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  style={{ padding: '0.5rem 1rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
                >
                  {submittingReview ? 'Submitting...' : 'Post Review'}
                </button>
              </form>
            )}

            {/* Review List */}
            {reviewsData.reviews.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>No customer reviews yet. Be the first to review!</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {reviewsData.reviews.map((rev) => (
                  <div key={rev.id || rev.uid} style={{ background: 'var(--bg-card-subtle)', padding: '0.75rem', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: '0.88rem', color: 'var(--text-heading)' }}>{rev.author_name || rev.first_name || 'Verified Buyer'}</strong>
                      <StarRating rating={rev.rating} size="0.8rem" showNumber={false} />
                    </div>
                    {rev.comment && <p style={{ margin: '0.35rem 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{rev.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Modal Bottom Footer with Cancel Button */}
        <div style={{ padding: '0.75rem 1.25rem', borderTop: '1px solid #e2e8f0', background: 'var(--bg-card-subtle)', display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '0.6rem 1.35rem',
              borderRadius: 8,
              border: '1.5px solid #94a3b8',
              background: 'var(--bg-card)',
              color: 'var(--text-heading)',
              fontWeight: 800,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            ✕ Close Window
          </button>
        </div>
      </div>

      {/* ── High-Resolution Fullscreen Lightbox Zoom Modal ── */}
      {isFullscreenZoom && (
        <div
          onClick={() => setIsFullscreenZoom(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(10, 15, 29, 0.96)',
            backdropFilter: 'blur(10px)',
            zIndex: 100030,
            display: 'flex',
            flexDirection: 'column',
            animation: 'fadeIn 0.2s ease-out'
          }}
        >
          {/* Lightbox Top Controls Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              padding: '0.85rem 1.25rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'rgba(15, 23, 42, 0.85)',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#fff'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <span style={{ fontWeight: 800, color: '#38bdf8', fontSize: '0.95rem' }}>
                #{product.design_number}
              </span>
              <span style={{ color: 'var(--text-light)', fontSize: '0.85rem' }}>
                High-Resolution Preview ({selectedImageIndex + 1} of {images.length || 1})
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={handleZoomIn}
                style={{
                  background: 'rgba(255, 255, 255, 0.12)',
                  color: '#fff',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: 6,
                  padding: '0.35rem 0.65rem',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  cursor: 'pointer'
                }}
                title="Zoom In"
              >
                🔍 +
              </button>

              <button
                type="button"
                onClick={handleZoomOut}
                style={{
                  background: 'rgba(255, 255, 255, 0.12)',
                  color: '#fff',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: 6,
                  padding: '0.35rem 0.65rem',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  cursor: 'pointer'
                }}
                title="Zoom Out"
              >
                🔍 −
              </button>

              <button
                type="button"
                onClick={handleResetZoom}
                style={{
                  background: '#38bdf8',
                  color: 'var(--text-heading)',
                  border: 'none',
                  borderRadius: 6,
                  padding: '0.35rem 0.65rem',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  cursor: 'pointer'
                }}
                title="Reset Zoom (1x)"
              >
                🔄 {zoomLevel.toFixed(1)}x
              </button>

              <button
                type="button"
                onClick={() => setIsFullscreenZoom(false)}
                style={{
                  background: '#ef4444',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  padding: '0.35rem 0.75rem',
                  fontWeight: 800,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  marginLeft: '0.5rem'
                }}
                title="Close Fullscreen View"
              >
                ✕ Close
              </button>
            </div>
          </div>

          {/* Lightbox Center Image Canvas */}
          <div
            ref={lightboxContainerRef}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              padding: '1rem',
              cursor: zoomLevel > 1 ? 'grab' : 'zoom-in',
              touchAction: 'none',
              userSelect: 'none',
              WebkitUserSelect: 'none'
            }}
            onDoubleClick={handleToggleZoom}
            onMouseMove={handleImageMouseMove}
          >
            {images.length > 0 && (
              <img
                src={getImageUrl(images[selectedImageIndex], 'original')}
                alt={`Design ${product.design_number} fullscreen view`}
                style={{
                  maxWidth: '90vw',
                  maxHeight: '80vh',
                  objectFit: 'contain',
                  transform: `scale(${zoomLevel})`,
                  transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                  transition: 'transform 0.15s ease-out',
                  boxShadow: '0 20px 50px rgba(0,0,0,0.8)',
                  borderRadius: 8
                }}
              />
            )}
          </div>

          {/* Lightbox Bottom Thumbnails */}
          {images.length > 1 && (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                padding: '0.75rem',
                display: 'flex',
                justifyContent: 'center',
                gap: '0.65rem',
                background: 'rgba(15, 23, 42, 0.9)',
                borderTop: '1px solid rgba(255, 255, 255, 0.1)'
              }}
            >
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIndex(idx)}
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 6,
                    overflow: 'hidden',
                    border: selectedImageIndex === idx ? '2.5px solid #38bdf8' : '1px solid rgba(255,255,255,0.3)',
                    padding: 0,
                    background: 'var(--nav-bg)',
                    cursor: 'pointer',
                    opacity: selectedImageIndex === idx ? 1 : 0.6
                  }}
                >
                  <img
                    src={getImageUrl(img, 'icon')}
                    alt={`Thumbnail ${idx + 1}`}
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Main Catalog Page Component ── */
export default function ProductCatalog({
  currentUser,
  onAddToCart,
  cart = [],
  onUpdateQuantity,
  onRemoveFromCart,
  onClearCart,
  cartCount = 0
}) {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedThickness, setSelectedThickness] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [sliderMax, setSliderMax] = useState(10000);
  const [maxPrice, setMaxPrice] = useState(10000);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [addedItemUid, setAddedItemUid] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    fetchProducts();
    fetchOffers();
  }, []);

  async function fetchOffers() {
    try {
      const res = await getActiveOffers();
      setOffers(res.data || []);
    } catch (e) {
      console.warn('Failed to load active offers:', e);
    }
  }

  async function fetchProducts() {
    setLoading(true);
    try {
      const res = await request('/stock/catalog');
      const items = res.data || [];
      setProducts(items);
      if (items.length > 0) {
        const highestPrice = Math.max(...items.map((i) => Number(i.selling_price_per_piece || 0)), 1000);
        const topBound = Math.ceil(highestPrice / 500) * 500;
        setSliderMax(topBound);
        setMaxPrice(topBound);
      }
    } catch (e) {
      console.error('Failed to load catalog products:', e);
    } finally {
      setLoading(false);
    }
  }

  const handleAdd = (item, qty = 1) => {
    const existing = cart.find((c) => c.uid === item.uid);
    if (existing) {
      setToastMessage(`Design #${item.design_number} is already in your cart (${existing.quantity} sheets).`);
      setIsCartOpen(true);
      return;
    }
    if (onAddToCart) {
      onAddToCart(item, qty);
      setAddedItemUid(item.uid);
      setToastMessage(`Added Design #${item.design_number} (${qty} sheet${qty > 1 ? 's' : ''}) to cart`);
      setTimeout(() => setAddedItemUid(null), 1500);
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  // Filter & Sort Products
  let filtered = products.filter((p) => {
    const sellingPrice = Number(p.selling_price_per_piece || 0);
    if (sellingPrice <= 0) return false;

    const s = search.toLowerCase();
    const matchSearch =
      !search ||
      String(p.design_number).toLowerCase().includes(s) ||
      String(p.product_name || '').toLowerCase().includes(s) ||
      String(p.design_name || '').toLowerCase().includes(s) ||
      String(p.design_code || '').toLowerCase().includes(s) ||
      String(p.color_tone || '').toLowerCase().includes(s);
    const matchThick = !selectedThickness || String(p.thickness_mm) === selectedThickness;
    const matchPrice = sellingPrice <= maxPrice;

    const availablePcs = Number(p.available_pcs || 0);
    const avgRating = Number(p.avg_rating || 0);

    let matchCategory = true;
    if (selectedCategory === 'in_stock') matchCategory = availablePcs > 0;
    if (selectedCategory === 'thick_6') matchCategory = String(p.thickness_mm) === '6';
    if (selectedCategory === 'rated_4') matchCategory = avgRating >= 4.0;
    if (selectedCategory === 'sold_out') matchCategory = availablePcs <= 0;
    if (selectedCategory === 'deals') {
      const offerCheck = calculateProductOffer(p, offers, 1);
      matchCategory = offerCheck.hasOffer;
    }

    return matchSearch && matchThick && matchPrice && matchCategory;
  });

  // Sorting
  filtered.sort((a, b) => {
    if (sortBy === 'price_low') return Number(a.selling_price_per_piece || 0) - Number(b.selling_price_per_piece || 0);
    if (sortBy === 'price_high') return Number(b.selling_price_per_piece || 0) - Number(a.selling_price_per_piece || 0);
    if (sortBy === 'rating') return Number(b.avg_rating || 0) - Number(a.avg_rating || 0);
    if (sortBy === 'design') return String(a.design_number).localeCompare(String(b.design_number));
    return 0;
  });

  // Business Analytics: Log Search Queries & Unmet Customer Demand
  useEffect(() => {
    const trimmed = search.trim();
    if (!trimmed || trimmed.length < 2) return;

    const timer = setTimeout(() => {
      logSearchDemand({
        queryText: trimmed,
        searchType: 'text',
        resultsCount: filtered.length,
        userUid: currentUser?.uid || null
      }).catch(() => { });
    }, 1500);

    return () => clearTimeout(timer);
  }, [search, filtered.length, currentUser]);

  // Active Catalog Banners Discovery
  const activeCatalogOffers = offers.filter((o) => o.show_in_catalog);
  const leftOffer = activeCatalogOffers.find(
    (o) => o.banner_position === 'left' || o.banner_position === 'both'
  );
  const rightOffer =
    activeCatalogOffers.find(
      (o) => o.banner_position === 'right' || (o.banner_position === 'both' && o.uid !== leftOffer?.uid)
    ) || (leftOffer?.banner_position === 'both' ? leftOffer : null);

  return (
    <div className="customer-store-wrapper">
      {/* Top Navbar */}
      <CustomerNavbar
        cartCount={cartCount}
        onOpenCart={() => setIsCartOpen(true)}
        currentUser={currentUser}
      />

      {/* Top Announcement Ticker */}
      <OfferAnnouncementTicker
        offers={offers}
        onFilterDeals={() => setSelectedCategory('deals')}
      />

      <main style={{ maxWidth: 1540, width: '100%', margin: '0 auto', padding: '1rem', flex: 1 }}>
        <div className="cust-catalog-layout">
          {/* Left Tower Offer Banner (Desktop) */}
          {leftOffer && (
            <aside className="cust-banner-tower-col">
              <OfferBannerTower
                offer={leftOffer}
                position="left"
                products={products}
                onSelectProduct={(p) => setSelectedProduct(p)}
              />
            </aside>
          )}

          {/* Center Column: Filters & Products Grid */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Mobile Offer Strip Banner (Tablets & Mobile) */}
            {activeCatalogOffers.length > 0 && (
              <div className="cust-mobile-offer-strip">
                <div
                  style={{
                    background: 'linear-gradient(135deg, #1e1b4b, #0f172a)',
                    color: '#fff',
                    padding: '0.85rem 1rem',
                    borderRadius: 12,
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                  }}
                >
                  <div>
                    <span className="cust-offer-fire-badge" style={{ fontSize: '0.65rem', padding: '0.15rem 0.45rem' }}>
                      🔥 {activeCatalogOffers[0].badge_text || 'SPECIAL OFFER'}
                    </span>
                    <h4 style={{ margin: '0.25rem 0 0', fontSize: '0.92rem', fontWeight: 800 }}>
                      {activeCatalogOffers[0].banner_headline || activeCatalogOffers[0].title}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('deals')}
                    style={{
                      background: '#ef4444',
                      color: '#fff',
                      border: 'none',
                      padding: '0.4rem 0.8rem',
                      borderRadius: 8,
                      fontWeight: 800,
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    View Deals ➔
                  </button>
                </div>
              </div>
            )}

            {/* Category Pills */}
            <div className="cust-category-pills">
              <button
                type="button"
                className={`cust-pill ${selectedCategory === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('all')}
              >
                🎨 All Designs ({products.length})
              </button>
              <button
                type="button"
                className={`cust-pill ${selectedCategory === 'deals' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('deals')}
                style={
                  selectedCategory === 'deals'
                    ? { background: 'linear-gradient(135deg, #ef4444, #f97316)', borderColor: '#ef4444', color: '#fff' }
                    : { borderColor: '#fca5a5', color: '#dc2626' }
                }
              >
                🔥 Deals & Offers ({products.filter((p) => calculateProductOffer(p, offers, 1).hasOffer).length})
              </button>
              <button
                type="button"
                className={`cust-pill ${selectedCategory === 'in_stock' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('in_stock')}
              >
                ✓ In Stock ({products.filter((p) => Number(p.available_pcs || 0) > 0).length})
              </button>
              <button
                type="button"
                className={`cust-pill ${selectedCategory === 'thick_6' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('thick_6')}
              >
                💎 6mm Heavy-Duty
              </button>
              <button
                type="button"
                className={`cust-pill ${selectedCategory === 'rated_4' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('rated_4')}
              >
                ⭐ Top Rated (4.0+ ★)
              </button>
              <button
                type="button"
                className={`cust-pill ${selectedCategory === 'sold_out' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('sold_out')}
              >
                ⚠️ Sold Out
              </button>
            </div>

            {/* Filter Toolbar */}
            <div className="cust-filter-bar">
              <div style={{ flex: '2 1 200px', position: 'relative' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                  🔍 Search Catalog
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    id="tour-search-bar"
                    placeholder="Search design #, product, or design name..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.6rem 2.2rem 0.6rem 0.75rem',
                      borderRadius: 8,
                      border: '1.5px solid #cbd5e1',
                      fontSize: '0.9rem'
                    }}
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      style={{
                        position: 'absolute',
                        right: 8,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-light)',
                        cursor: 'pointer',
                        fontSize: '0.9rem',
                        fontWeight: 700
                      }}
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              <div style={{ flex: '1 1 130px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                  Thickness
                </label>
                <select
                  value={selectedThickness}
                  onChange={(e) => setSelectedThickness(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.75rem',
                    borderRadius: 8,
                    border: '1.5px solid #cbd5e1',
                    fontSize: '0.9rem',
                    background: 'var(--bg-card)'
                  }}
                >
                  <option value="">All Thicknesses</option>
                  <option value="2">2 mm</option>
                  <option value="3">3 mm</option>
                  <option value="5">5 mm</option>
                  <option value="6">6 mm</option>
                  <option value="9">9 mm</option>
                  <option value="12">12 mm</option>
                  <option value="18">18 mm</option>
                </select>
              </div>

              <div style={{ flex: '1 1 140px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                  Sort Results
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.75rem',
                    borderRadius: 8,
                    border: '1.5px solid #cbd5e1',
                    fontSize: '0.9rem',
                    background: 'var(--bg-card)'
                  }}
                >
                  <option value="featured">✨ Featured</option>
                  <option value="price_low">💰 Price: Low to High</option>
                  <option value="price_high">💎 Price: High to Low</option>
                  <option value="rating">⭐ Highest Rated</option>
                  <option value="design">🔢 Design Number</option>
                </select>
              </div>

              <div style={{ flex: '2 1 180px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Max Price</label>
                  <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#2563eb' }}>Up to ₹{maxPrice}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max={sliderMax}
                  step="50"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  style={{ width: '100%', cursor: 'pointer' }}
                />
              </div>
            </div>

            {/* Results Banner */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                Showing <strong>{filtered.length}</strong> designs
              </span>

              {(search || selectedThickness || selectedCategory !== 'all' || maxPrice < sliderMax) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setSelectedThickness('');
                    setSelectedCategory('all');
                    setMaxPrice(sliderMax);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#2563eb',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    textDecoration: 'underline'
                  }}
                >
                  Reset filters
                </button>
              )}
            </div>

            {/* Products Grid */}
            {loading ? (
              <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>⏳</div>
                <h3>Loading designs...</h3>
              </div>
            ) : filtered.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3.5rem 1.5rem', background: 'var(--bg-card)', borderRadius: 16, border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🔍</div>
                <h3 style={{ margin: '0 0 0.35rem', color: 'var(--text-heading)' }}>No designs matched your filters</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1.25rem' }}>Try clearing your search or price filter.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setSelectedThickness('');
                    setSelectedCategory('all');
                    setMaxPrice(sliderMax);
                  }}
                  style={{ padding: '0.55rem 1.25rem', background: 'var(--nav-bg)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700 }}
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="cust-products-grid">
                {filtered.map((item, idx) => {
                  const cartItem = cart.find((c) => c.uid === item.uid);
                  return (
                    <ProductCard
                      key={item.uid}
                      product={item}
                      onSelect={(p) => setSelectedProduct(p)}
                      onAddToCart={handleAdd}
                      isAdded={addedItemUid === item.uid}
                      isFirstCard={idx === 0}
                      isInCart={Boolean(cartItem)}
                      cartQty={cartItem ? (cartItem.quantity || 1) : 0}
                      onUpdateQuantity={onUpdateQuantity}
                      onOpenCart={() => setIsCartOpen(true)}
                      offers={offers}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Tower Offer Banner (Desktop) */}
          {rightOffer && (
            <aside className="cust-banner-tower-col">
              <OfferBannerTower
                offer={rightOffer}
                position="right"
                products={products}
                onSelectProduct={(p) => setSelectedProduct(p)}
              />
            </aside>
          )}
        </div>

        {/* Modal */}
        {selectedProduct && (
          <ProductDetailModal
            product={selectedProduct}
            currentUser={currentUser}
            onClose={() => setSelectedProduct(null)}
            onAddToCart={handleAdd}
            onBuyNow={() => navigate('/checkout')}
            onReviewUpdated={fetchProducts}
            cartItem={cart.find((c) => c.uid === selectedProduct.uid)}
            onUpdateQuantity={onUpdateQuantity}
            onOpenCart={() => {
              setSelectedProduct(null);
              setIsCartOpen(true);
            }}
            offers={offers}
          />
        )}

        {/* Cart Drawer */}
        <CartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          cart={cart}
          onUpdateQuantity={onUpdateQuantity}
          onRemoveFromCart={onRemoveFromCart}
          onClearCart={onClearCart}
        />

        {/* Toast */}
        {toastMessage && (
          <div className="cust-toast">
            <span>🛒 {toastMessage}</span>
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              style={{
                background: '#2563eb',
                color: '#fff',
                border: 'none',
                padding: '0.35rem 0.75rem',
                borderRadius: 6,
                fontWeight: 700,
                fontSize: '0.78rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              View Cart
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
