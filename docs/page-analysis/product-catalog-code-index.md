# Product Catalog - Code Index (Scope Lock)

**Page Name:** Product Catalog  
**Module:** Catalog / E-Commerce  
**Route:** `/catalog`  
**Index Status:** `BUILT_UNCONFIRMED` (Pending User Confirmation to LOCK)  
**Total Files Mapped:** 15  
**Total Lines:** 5293  
**Total Size:** 190.84 KB  
**Generated At:** 2026-10-19T10:50:18.273Z  

---

## 1. Mapped Code Files (`ap_files`)

| Scope Level | File Path | Type | Lines | Size (bytes) | SHA-256 Hash | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/Catalog/ProductCatalog.jsx` | UI | 2755 | 102756 | `b21d525e20fa45b3...` | None (Page Exclusive) |
| **SHARED** | `frontend/src/components/CustomerNavbar.jsx` | UI | 251 | 8818 | `27d75ad141590b67...` | All Customer/Catalog Pages, Checkout, Orders |
| **SHARED** | `frontend/src/components/CartDrawer.jsx` | UI | 710 | 28812 | `9af4d94c805f70c7...` | CustomerNavbar, Checkout |
| **SHARED** | `frontend/src/api/orders.js` | API | 95 | 2843 | `423a4e0d99c8387c...` | Checkout, OrderTracker, AdminOrders, CustomerOrders |
| **SHARED** | `frontend/src/api/offers.js` | API | 27 | 1092 | `2d3f952c9cf3d451...` | OfferMaster, Checkout |
| **SHARED** | `frontend/src/utils/apiConfig.js` | CONFIG | 37 | 1391 | `39bab0873288ddd5...` | Entire Frontend |
| **SHARED** | `backend/routes/stockRoutes.cjs` | API | 14 | 632 | `9e1ad92a0f80538b...` | StockCheck, StockInward, Billing |
| **SHARED** | `backend/routes/orderRoutes.cjs` | API | 26 | 1040 | `39b201115ec9b988...` | AdminOrders, Checkout, AdvanceTracker |
| **SHARED** | `backend/routes/offerRoutes.cjs` | API | 47 | 1589 | `c13d25742bc3d95c...` | OfferMaster, Checkout |
| **SHARED** | `backend/controllers/stockController.cjs` | SERVICE | 150 | 5318 | `937e10b9a31b2f6d...` | Stock Inward, Billing, Stock Check |
| **SHARED** | `backend/controllers/orderController.cjs` | SERVICE | 243 | 7516 | `5133472b2b7f3236...` | Orders, Checkout, Feedback |
| **SHARED** | `backend/controllers/offerController.cjs` | SERVICE | 140 | 3718 | `ce6ae4ccf301463d...` | Offer Master, Discounts |
| **SHARED** | `backend/models/stockModel.cjs` | SQL_PROC | 462 | 18507 | `855e683d0a798bd6...` | Stock Master, Billing, Stock Inward |
| **SHARED** | `backend/models/feedbackModel.cjs` | SQL_PROC | 108 | 3767 | `e2fd077edfc8b1c2...` | Customer Reviews, Orders |
| **SHARED** | `backend/models/offerModel.cjs` | SQL_PROC | 228 | 7624 | `b988cc77a3dc65c4...` | Offer System, Billing discounts |

---

## 2. Code Index / Scope Map (`ap_code_map`)

The AI may operate **ONLY** within these mapped functions and lines once locked.

| Item Type | Item Name | Function / Component | Lines | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Star Rating Visualizer & Aggregate Badge | `StarRating` | L11–L38 | **CORE** | `EDITABLE` |
| `FIELD` | Interactive Star Rating Picker Input | `StarRatingPicker` | L41–L70 | **CORE** | `EDITABLE` |
| `CALCULATION` | Calculate Product Tiered Offer & Discount Formula | `calculateProductOffer` | L73–L210 | **CORE** | `EDITABLE` |
| `BUTTON` | Promotional Banner Tower & Deal Selection | `OfferBannerTower` | L211–L452 | **CORE** | `EDITABLE` |
| `BUTTON` | Announcement Deals Ticker & Filter Action | `OfferAnnouncementTicker` | L453–L489 | **CORE** | `EDITABLE` |
| `BUTTON` | Product Card Tile, Quick Add & Stock Availability Badge | `ProductCard` | L490–L1101 | **CORE** | `EDITABLE` |
| `BUTTON` | Product Detail Modal: AR Viewer, Zoom & Gallery | `ProductDetailModal` | L1102–L1350 | **CORE** | `EDITABLE` |
| `VALIDATION` | Quantity Input Range & Max Stock Boundary Check | `ProductDetailModal.handleQtyChange` | L1366–L1381 | **CORE** | `EDITABLE` |
| `BUTTON` | Add to Cart and Buy Now Handlers with Discount Attribution | `ProductDetailModal.handleAddWithQty` | L1388–L1423 | **CORE** | `EDITABLE` |
| `VALIDATION` | Customer Review Rating & Feedback Form Submission | `ProductDetailModal.handleSubmitReview` | L1424–L1460 | **CORE** | `EDITABLE` |
| `API` | Fetch Catalog Products & Active Offers on Init | `ProductCatalog.fetchProducts / fetchOffers` | L2251–L2282 | **CORE** | `EDITABLE` |
| `SEARCH` | Multi-attribute Filter (Thickness, Price, Category, Deals) | `ProductCatalog.filtered` | L2300–L2330 | **CORE** | `EDITABLE` |
| `RULE` | Catalog Sorting (Price Low/High, Rating, Design #) | `ProductCatalog.sorting` | L2332–L2340 | **CORE** | `EDITABLE` |
| `API` | Search Demand & Analytics Debounced Telemetry Logger | `ProductCatalog.useEffect.logSearchDemand` | L2341–L2360 | **CORE** | `EDITABLE` |
| `API` | GET /stock/catalog endpoint route definition | `router.get(/catalog)` | L10–L10 | **SHARED** | `READ_ONLY` |
| `API` | getCatalogList controller handler | `exports.getCatalogList` | L143–L153 | **SHARED** | `READ_ONLY` |
| `QUERY` | getCatalogList multi-table live inventory join query | `getCatalogList` | L315–L420 | **SHARED** | `READ_ONLY` |
| `API` | POST /feedback & GET /feedback/:stockUid endpoint routes | `router.post(/feedback) & router.get(/feedback/:stockUid)` | L11–L12 | **SHARED** | `READ_ONLY` |
| `API` | POST /log-search query demand tracker route | `router.post(/log-search)` | L8–L8 | **SHARED** | `READ_ONLY` |
| `API` | GET /offers/active promotional deals route | `router.get(/active)` | L37–L37 | **SHARED** | `READ_ONLY` |

---

## 3. Database Objects Snapshot (`ap_schema_snapshot`)

The following database tables are live dependencies for the Product Catalog in `inventory_erp`:
- `stock_master`
- `size_master`
- `product_name_master`
- `design_name_master`
- `stock_inward`
- `bill_items`
- `advance_prebook_items`
- `customer_advance`
- `orders_master`
- `order_items`
- `product_feedback`
- `offers`
- `search_demand_logs`

---

## 4. Hidden Logic Search Findings
- **Real-time Inventory Subtractions:** The catalog SQL query dynamically computes `available_pcs` as:
  `(total_inward_pcs - total_billed_pcs - total_prebooked_pcs - total_ordered_pcs)`.
- **Pre-booking Integration:** Connects to `customer_advance` where `is_prebook = 1` and `is_converted_to_bill = 0`.
- **Pending E-Commerce Orders:** Subtracts all open customer orders with status `('Pending', 'Placed', 'Processing', 'Confirmed', 'Shipped')`.
- **Search Demand Analytics:** Debounced background logging via `POST /orders/log-search` logs queries $ge 2$ characters to `search_demand_logs`.
