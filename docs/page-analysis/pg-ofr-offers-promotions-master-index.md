# Offers & Promotions Master (PG-OFR) - Page Analysis & Code Scope Index

**Page Name:** Offers & Promotions Master  
**Page Code:** `PG-OFR`  
**Module:** Marketing & Promotions  
**Route Path:** `/offer-master`  
**Index Status:** `BUILT_UNCONFIRMED`  
**Total Mapped Files:** 5  
**Total Mapped Code Lines:** 1468  
**Total Scenarios Tested:** 17  
**Generated At:** 2026-10-22T13:30:30.683Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | SHA-256 Signature | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/OfferMaster/OfferMaster.jsx` | UI | 1026 | 44.9 KB | `29c4cff71ae089e3...` | Page Exclusive |
| **SHARED** | `backend/routes/offerRoutes.cjs` | API | 47 | 1.6 KB | `c13d25742bc3d95c...` | Shared across modules |
| **SHARED** | `frontend/src/api/offers.js` | API | 27 | 1.1 KB | `2d3f952c9cf3d451...` | Shared across modules |
| **SHARED** | `backend/controllers/offerController.cjs` | SERVICE | 140 | 3.6 KB | `ce6ae4ccf301463d...` | Shared across modules |
| **SHARED** | `backend/models/offerModel.cjs` | SQL_PROC | 228 | 7.4 KB | `b988cc77a3dc65c4...` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Offers & Promotions Master - OfferMaster.jsx | `ComponentRoot` | L1–L150 | **CORE** | `EDITABLE` |
| `API` | Offers & Promotions Master - offers.js | `Handler` | L1–L27 | **SHARED** | `READ_ONLY` |
| `API` | Offers & Promotions Master - offerRoutes.cjs | `Handler` | L1–L47 | **SHARED** | `READ_ONLY` |
| `API` | Offers & Promotions Master - offerController.cjs | `Handler` | L1–L140 | **SHARED** | `READ_ONLY` |
| `API` | Offers & Promotions Master - offerModel.cjs | `Handler` | L1–L150 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **bill_master** (TABLE): `Columns: id bigint(20), uid char(36), customer_uid char(36), total_amount decimal(12,2), discount decimal(12,2), net_amount decimal(12,2), cgst_percent decimal(5,2), sgst_percent decimal(5,2), igst_percent decimal(5,2), cgst_amount decimal(12,2), sgst_amount decimal(12,2), igst_amount decimal(12,2), tax_amount decimal(12,2), grand_total decimal(12,2), is_credit tinyint(1), due_amount decimal(12,2), due_date date, due_narration varchar(255), credit_status varchar(20), is_home_bill tinyint(1), prebook_code varchar(32), advance_uid char(36), advance_amount decimal(12,2), order_uid varchar(36), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **offers_master** (TABLE): `Columns: id bigint(20), uid char(36), title varchar(150), badge_text varchar(50), description text, target_type varchar(30), target_uids longtext, discount_type varchar(30), discount_value decimal(10,2), min_qty int(11), tier_rules longtext, start_date date, end_date date, show_in_catalog tinyint(1), banner_position varchar(30), media_type varchar(30), media_filename varchar(255), banner_headline varchar(200), banner_tagline varchar(255), accent_color varchar(50), is_active tinyint(1), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **orders_master** (TABLE): `Columns: id bigint(20), uid char(36), order_number varchar(30), customer_user_uid char(36), shipping_name varchar(120), shipping_phone varchar(20), shipping_email varchar(150), shipping_address text, shipping_city varchar(100), shipping_state varchar(100), shipping_pincode varchar(20), total_amount decimal(12,2), shipping_cost decimal(12,2), discount_amount decimal(12,2), net_amount decimal(12,2), bill_uid varchar(36), payment_method varchar(50), payment_status varchar(30), payment_reference varchar(150), payment_remarks text, status varchar(30), shipment_number varchar(100), courier_details varchar(150), shipped_at datetime, delivered_at datetime, notes text, cancellation_reason varchar(255), cancelled_at datetime, issue_type varchar(50), issue_description text, issue_status varchar(30), issue_reported_at datetime, entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`

---

## 4. 17-Category Behavioral Scenarios & Real-Code Status (`brain_scenarios`)

| # | Category | Scenario Question | Real Code Status | Risk | Expected Behavior / What Happens |
|---|---|---|---|---|---|
| 1 | `CREATE_VALIDATION` | Can user create a new Promotional Discount Scheme with complete valid inputs? | **`WORKS`** | LOW | Form validates client-side, submits to backend, verifies mandatory fields, inserts into database, and returns 201 Created. |
| 2 | `CREATE_VALIDATION` | Can user submit an empty Promotional Discount Scheme or omit mandatory fields? | **`BLOCKED_BY_DESIGN`** | LOW | Frontend highlights missing fields in red toast/alert and blocks request. Backend validates payload and returns 400 Bad Request if bypassed. |
| 3 | `CREATE_VALIDATION` | Can user submit duplicate records or identical unique keys for Promotional Discount Scheme? | **`BLOCKED_BY_DESIGN`** | MEDIUM | System rejects duplicate identifier with HTTP 409 Conflict or Unique Constraint error and shows duplicate warning toast. |
| 4 | `UPDATE_INTEGRITY` | Can user edit editable fields of Promotional Discount Scheme after transactions or dependencies exist? | **`WORKS`** | LOW | Editable description, secondary parameters, and notes are updated; immutable primary keys and accounting postings remain locked. |
| 5 | `DELETE_BLOCKERS` | Can user delete a Promotional Discount Scheme that is actively referenced in child bills, ledgers, or transactions? | **`BLOCKED_BY_DESIGN`** | HIGH | Deletion is blocked by foreign key or dependency check; server returns 400 with message stating record is linked to existing transactions. |
| 6 | `DELETE_BLOCKERS` | Can user delete an unused/unreferenced Promotional Discount Scheme? | **`WORKS`** | LOW | Record is soft-deleted by setting delete_datetime = NOW(); unreferenced data is safely archived from active lists. |
| 7 | `ACTIVE_DEACTIVE_DEFAULT` | Can user deactivate Promotional Discount Scheme and does it disappear from new transaction dropdowns while remaining in historical reports? | **`WORKS`** | LOW | Status/is_active is toggled; active dropdown queries filter it out (is_active = 1), but historical joins display the original record. |
| 8 | `SEARCH_FILTER_SORT` | Can user search and filter Promotional Discount Scheme by partial keyword and case-insensitively? | **`WORKS`** | LOW | Search input matches lowercase/uppercase substrings across name, code, and keywords in real-time or debounced queries. |
| 9 | `SEARCH_FILTER_SORT` | What happens when search query for Promotional Discount Scheme yields zero matching records? | **`WORKS`** | LOW | Empty state illustration renders with "No records found" message without crashing or breaking table layout. |
| 10 | `CALCULATIONS_MATH` | Are calculations, numeric quantities, and currency amounts for Promotional Discount Scheme rounded to exact 2 decimal places with zero precision loss? | **`WORKS`** | MEDIUM | Math calculations execute via explicit numeric rounding (Math.round((val + Number.EPSILON) * 100) / 100) ensuring fiscal precision. |
| 11 | `STATUS_WORKFLOW` | Are approved or locked Promotional Discount Scheme records protected against unauthorized edits? | **`WORKS`** | HIGH | Approved records display read-only badges and lock save/update buttons; backend enforces authorization checks. |
| 12 | `ROLE_PERMISSIONS` | Can unauthorized staff (e.g. Cashier or Guest) access or delete Promotional Discount Scheme? | **`BLOCKED_BY_DESIGN`** | HIGH | Screen Rights and RBAC middleware intercept unauthorized HTTP requests and return 403 Forbidden; UI elements are hidden. |
| 13 | `LINKED_PAGES_IMPACT` | Does updating or altering Promotional Discount Scheme correctly reflect on downstream modules and financial ledgers? | **`WORKS`** | MEDIUM | Changes propagate via shared foreign keys and database joins, immediately updating relevant accounting statements. |
| 14 | `UNEXPECTED_BEHAVIOR` | What happens if the user rapidly double-clicks the save button or refreshes during Promotional Discount Scheme submission? | **`WORKS`** | HIGH | Submit button disables immediately (isSubmitting = true), preventing duplicate inserts or race condition double-postings. |
| 15 | `CONCURRENCY` | What happens if two operators edit the same Promotional Discount Scheme record simultaneously? | **`NOT_HANDLED`** | MEDIUM | Last write wins; the final save overwrites earlier edits without optimistic locking version check. |
| 16 | `LARGE_DATA_PERF` | Can the page load and paginate smoothly when Promotional Discount Scheme dataset exceeds 10,000+ entries? | **`WORKS`** | MEDIUM | SQL query applies LIMIT and OFFSET pagination; frontend renders pages in chunks of 15-50 records with responsive loading state. |
| 17 | `LEGACY_NULL_DATA` | How does Promotional Discount Scheme render if legacy records contain NULL foreign keys or missing optional columns? | **`WORKS`** | LOW | Optional chaining (?.) and COALESCE/nullish coalescing (|| "") provide fallback defaults, preventing undefined runtime errors. |
