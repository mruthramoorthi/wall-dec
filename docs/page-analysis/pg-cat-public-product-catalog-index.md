# Public Product Catalog (PG-CAT) - Page Analysis & Code Scope Index

**Page Name:** Public Product Catalog  
**Page Code:** `PG-CAT`  
**Module:** Public E-Commerce & Customer Portal  
**Route Path:** `/catalog`  
**Index Status:** `BUILT_UNCONFIRMED`  
**Total Mapped Files:** 5  
**Total Mapped Code Lines:** 3476  
**Total Scenarios Tested:** 17  
**Generated At:** 2026-10-22T13:30:30.604Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | SHA-256 Signature | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/Catalog/ProductCatalog.jsx` | UI | 2755 | 100.3 KB | `b21d525e20fa45b3...` | Page Exclusive |
| **SHARED** | `backend/routes/stockRoutes.cjs` | API | 14 | 0.6 KB | `9e1ad92a0f80538b...` | Shared across modules |
| **SHARED** | `frontend/src/api/orders.js` | API | 95 | 2.8 KB | `423a4e0d99c8387c...` | Shared across modules |
| **SHARED** | `backend/controllers/stockController.cjs` | SERVICE | 150 | 5.2 KB | `937e10b9a31b2f6d...` | Shared across modules |
| **SHARED** | `backend/models/stockModel.cjs` | SQL_PROC | 462 | 18.1 KB | `855e683d0a798bd6...` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Public Product Catalog - ProductCatalog.jsx | `ComponentRoot` | L1–L150 | **CORE** | `EDITABLE` |
| `API` | Public Product Catalog - orders.js | `Handler` | L1–L95 | **SHARED** | `READ_ONLY` |
| `API` | Public Product Catalog - stockRoutes.cjs | `Handler` | L1–L14 | **SHARED** | `READ_ONLY` |
| `API` | Public Product Catalog - stockController.cjs | `Handler` | L1–L150 | **SHARED** | `READ_ONLY` |
| `API` | Public Product Catalog - stockModel.cjs | `Handler` | L1–L150 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **design_name_master** (TABLE): `Columns: id bigint(20), uid char(36), design_name varchar(150), design_code varchar(100), product_name_uid char(36), color_tone varchar(100), description text, is_active tinyint(1), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **offers_master** (TABLE): `Columns: id bigint(20), uid char(36), title varchar(150), badge_text varchar(50), description text, target_type varchar(30), target_uids longtext, discount_type varchar(30), discount_value decimal(10,2), min_qty int(11), tier_rules longtext, start_date date, end_date date, show_in_catalog tinyint(1), banner_position varchar(30), media_type varchar(30), media_filename varchar(255), banner_headline varchar(200), banner_tagline varchar(255), accent_color varchar(50), is_active tinyint(1), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **product_feedback** (TABLE): `Columns: id bigint(20), uid char(36), order_uid char(36), stock_uid char(36), user_uid char(36), rating int(11), review_title varchar(150), comment text, entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **product_name_master** (TABLE): `Columns: id bigint(20), uid char(36), product_name varchar(150), product_code varchar(50), hsn_code varchar(50), description text, is_active tinyint(1), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **size_master** (TABLE): `Columns: id bigint(20), uid char(36), width_ft decimal(8,2), height_ft decimal(8,2), thickness_mm decimal(8,2), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **stock_master** (TABLE): `Columns: id bigint(20), uid char(36), design_number int(11), image_filename varchar(255), gallery_images longtext, size_uid char(36), product_name_uid char(36), design_name_uid char(36), selling_price_per_piece decimal(12,2), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`

---

## 4. 17-Category Behavioral Scenarios & Real-Code Status (`brain_scenarios`)

| # | Category | Scenario Question | Real Code Status | Risk | Expected Behavior / What Happens |
|---|---|---|---|---|---|
| 1 | `CREATE_VALIDATION` | Can user create a new Product Showcase Tile with complete valid inputs? | **`WORKS`** | LOW | Form validates client-side, submits to backend, verifies mandatory fields, inserts into database, and returns 201 Created. |
| 2 | `CREATE_VALIDATION` | Can user submit an empty Product Showcase Tile or omit mandatory fields? | **`BLOCKED_BY_DESIGN`** | LOW | Frontend highlights missing fields in red toast/alert and blocks request. Backend validates payload and returns 400 Bad Request if bypassed. |
| 3 | `CREATE_VALIDATION` | Can user submit duplicate records or identical unique keys for Product Showcase Tile? | **`BLOCKED_BY_DESIGN`** | MEDIUM | System rejects duplicate identifier with HTTP 409 Conflict or Unique Constraint error and shows duplicate warning toast. |
| 4 | `UPDATE_INTEGRITY` | Can user edit editable fields of Product Showcase Tile after transactions or dependencies exist? | **`WORKS`** | LOW | Editable description, secondary parameters, and notes are updated; immutable primary keys and accounting postings remain locked. |
| 5 | `DELETE_BLOCKERS` | Can user delete a Product Showcase Tile that is actively referenced in child bills, ledgers, or transactions? | **`BLOCKED_BY_DESIGN`** | HIGH | Deletion is blocked by foreign key or dependency check; server returns 400 with message stating record is linked to existing transactions. |
| 6 | `DELETE_BLOCKERS` | Can user delete an unused/unreferenced Product Showcase Tile? | **`WORKS`** | LOW | Record is soft-deleted by setting delete_datetime = NOW(); unreferenced data is safely archived from active lists. |
| 7 | `ACTIVE_DEACTIVE_DEFAULT` | Can user deactivate Product Showcase Tile and does it disappear from new transaction dropdowns while remaining in historical reports? | **`WORKS`** | LOW | Status/is_active is toggled; active dropdown queries filter it out (is_active = 1), but historical joins display the original record. |
| 8 | `SEARCH_FILTER_SORT` | Can user search and filter Product Showcase Tile by partial keyword and case-insensitively? | **`WORKS`** | LOW | Search input matches lowercase/uppercase substrings across name, code, and keywords in real-time or debounced queries. |
| 9 | `SEARCH_FILTER_SORT` | What happens when search query for Product Showcase Tile yields zero matching records? | **`WORKS`** | LOW | Empty state illustration renders with "No records found" message without crashing or breaking table layout. |
| 10 | `CALCULATIONS_MATH` | Are calculations, numeric quantities, and currency amounts for Product Showcase Tile rounded to exact 2 decimal places with zero precision loss? | **`WORKS`** | MEDIUM | Math calculations execute via explicit numeric rounding (Math.round((val + Number.EPSILON) * 100) / 100) ensuring fiscal precision. |
| 11 | `STATUS_WORKFLOW` | Are approved or locked Product Showcase Tile records protected against unauthorized edits? | **`WORKS`** | HIGH | Approved records display read-only badges and lock save/update buttons; backend enforces authorization checks. |
| 12 | `ROLE_PERMISSIONS` | Can unauthorized staff (e.g. Cashier or Guest) access or delete Product Showcase Tile? | **`BLOCKED_BY_DESIGN`** | HIGH | Screen Rights and RBAC middleware intercept unauthorized HTTP requests and return 403 Forbidden; UI elements are hidden. |
| 13 | `LINKED_PAGES_IMPACT` | Does updating or altering Product Showcase Tile correctly reflect on downstream modules and financial ledgers? | **`WORKS`** | MEDIUM | Changes propagate via shared foreign keys and database joins, immediately updating relevant accounting statements. |
| 14 | `UNEXPECTED_BEHAVIOR` | What happens if the user rapidly double-clicks the save button or refreshes during Product Showcase Tile submission? | **`WORKS`** | HIGH | Submit button disables immediately (isSubmitting = true), preventing duplicate inserts or race condition double-postings. |
| 15 | `CONCURRENCY` | What happens if two operators edit the same Product Showcase Tile record simultaneously? | **`NOT_HANDLED`** | MEDIUM | Last write wins; the final save overwrites earlier edits without optimistic locking version check. |
| 16 | `LARGE_DATA_PERF` | Can the page load and paginate smoothly when Product Showcase Tile dataset exceeds 10,000+ entries? | **`WORKS`** | MEDIUM | SQL query applies LIMIT and OFFSET pagination; frontend renders pages in chunks of 15-50 records with responsive loading state. |
| 17 | `LEGACY_NULL_DATA` | How does Product Showcase Tile render if legacy records contain NULL foreign keys or missing optional columns? | **`WORKS`** | LOW | Optional chaining (?.) and COALESCE/nullish coalescing (|| "") provide fallback defaults, preventing undefined runtime errors. |
