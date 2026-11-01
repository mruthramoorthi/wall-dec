# Stock Checking & Verification (PG-STC) - Page Analysis & Code Scope Index

**Page Name:** Stock Checking & Verification  
**Page Code:** `PG-STC`  
**Module:** Inventory & Suppliers  
**Route Path:** `/stock-check`  
**Index Status:** `BUILT_UNCONFIRMED`  
**Total Mapped Files:** 5  
**Total Mapped Code Lines:** 1186  
**Total Scenarios Tested:** 17  
**Generated At:** 2026-10-22T13:30:30.719Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | SHA-256 Signature | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/StockCheck/StockCheck.jsx` | UI | 811 | 35.5 KB | `f507b6190a9b3e9e...` | Page Exclusive |
| **SHARED** | `backend/routes/stockCheckRoutes.cjs` | API | 9 | 0.2 KB | `cc1b827fce134285...` | Shared across modules |
| **SHARED** | `frontend/src/api/client.js` | API | 70 | 2.3 KB | `27476806c462a365...` | Shared across modules |
| **SHARED** | `backend/controllers/stockCheckController.cjs` | SERVICE | 49 | 1.2 KB | `c6e7c729c0904e36...` | Shared across modules |
| **SHARED** | `backend/models/stockCheckModel.cjs` | SQL_PROC | 247 | 9.0 KB | `93fbebd11671ed5b...` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Stock Checking & Verification - StockCheck.jsx | `ComponentRoot` | L1–L150 | **CORE** | `EDITABLE` |
| `API` | Stock Checking & Verification - client.js | `Handler` | L1–L70 | **SHARED** | `READ_ONLY` |
| `API` | Stock Checking & Verification - stockCheckRoutes.cjs | `Handler` | L1–L9 | **SHARED** | `READ_ONLY` |
| `API` | Stock Checking & Verification - stockCheckController.cjs | `Handler` | L1–L49 | **SHARED** | `READ_ONLY` |
| `API` | Stock Checking & Verification - stockCheckModel.cjs | `Handler` | L1–L150 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **advance_prebook_items** (TABLE): `Columns: id int(11), uid char(36), advance_uid char(36), stock_uid char(36), pieces decimal(10,2), rate_per_piece decimal(12,2), line_amount decimal(12,2), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **bill_items** (TABLE): `Columns: id bigint(20), uid char(36), bill_uid char(36), stock_uid char(36), pieces int(11), rate_per_piece decimal(12,2), line_amount decimal(12,2), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime, is_home_bill tinyint(1)`
- **order_items** (TABLE): `Columns: id bigint(20), uid char(36), order_uid char(36), stock_uid char(36), design_number int(11), image_filename varchar(255), quantity int(11), unit_price decimal(12,2), total_price decimal(12,2), entry_datetime datetime, page_id int(11)`
- **stock_inward** (TABLE): `Columns: id bigint(20), uid char(36), is_opening tinyint(1), dealer_uid char(36), stock_uid char(36), product_name_uid char(36), design_name_uid char(36), size_uid char(36), pieces int(11), purchase_price_per_piece decimal(12,2), avg_total_rate decimal(12,2), total_purchase_amount decimal(12,2), paid_amount decimal(12,2), due_amount decimal(12,2), payment_mode varchar(30), bank_uid char(36), ref_number varchar(100), due_date date, due_narration text, credit_status enum('paid','partially_paid','unpaid'), avg_rate_per_piece decimal(12,2), selling_price_per_piece decimal(12,2), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **stock_master** (TABLE): `Columns: id bigint(20), uid char(36), design_number int(11), image_filename varchar(255), gallery_images longtext, size_uid char(36), product_name_uid char(36), design_name_uid char(36), selling_price_per_piece decimal(12,2), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`

---

## 4. 17-Category Behavioral Scenarios & Real-Code Status (`brain_scenarios`)

| # | Category | Scenario Question | Real Code Status | Risk | Expected Behavior / What Happens |
|---|---|---|---|---|---|
| 1 | `CREATE_VALIDATION` | Can user create a new Physical Stock Audit Count with complete valid inputs? | **`WORKS`** | LOW | Form validates client-side, submits to backend, verifies mandatory fields, inserts into database, and returns 201 Created. |
| 2 | `CREATE_VALIDATION` | Can user submit an empty Physical Stock Audit Count or omit mandatory fields? | **`BLOCKED_BY_DESIGN`** | LOW | Frontend highlights missing fields in red toast/alert and blocks request. Backend validates payload and returns 400 Bad Request if bypassed. |
| 3 | `CREATE_VALIDATION` | Can user submit duplicate records or identical unique keys for Physical Stock Audit Count? | **`BLOCKED_BY_DESIGN`** | MEDIUM | System rejects duplicate identifier with HTTP 409 Conflict or Unique Constraint error and shows duplicate warning toast. |
| 4 | `UPDATE_INTEGRITY` | Can user edit editable fields of Physical Stock Audit Count after transactions or dependencies exist? | **`WORKS`** | LOW | Editable description, secondary parameters, and notes are updated; immutable primary keys and accounting postings remain locked. |
| 5 | `DELETE_BLOCKERS` | Can user delete a Physical Stock Audit Count that is actively referenced in child bills, ledgers, or transactions? | **`BLOCKED_BY_DESIGN`** | HIGH | Deletion is blocked by foreign key or dependency check; server returns 400 with message stating record is linked to existing transactions. |
| 6 | `DELETE_BLOCKERS` | Can user delete an unused/unreferenced Physical Stock Audit Count? | **`WORKS`** | LOW | Record is soft-deleted by setting delete_datetime = NOW(); unreferenced data is safely archived from active lists. |
| 7 | `ACTIVE_DEACTIVE_DEFAULT` | Can user deactivate Physical Stock Audit Count and does it disappear from new transaction dropdowns while remaining in historical reports? | **`WORKS`** | LOW | Status/is_active is toggled; active dropdown queries filter it out (is_active = 1), but historical joins display the original record. |
| 8 | `SEARCH_FILTER_SORT` | Can user search and filter Physical Stock Audit Count by partial keyword and case-insensitively? | **`WORKS`** | LOW | Search input matches lowercase/uppercase substrings across name, code, and keywords in real-time or debounced queries. |
| 9 | `SEARCH_FILTER_SORT` | What happens when search query for Physical Stock Audit Count yields zero matching records? | **`WORKS`** | LOW | Empty state illustration renders with "No records found" message without crashing or breaking table layout. |
| 10 | `CALCULATIONS_MATH` | Are calculations, numeric quantities, and currency amounts for Physical Stock Audit Count rounded to exact 2 decimal places with zero precision loss? | **`WORKS`** | MEDIUM | Math calculations execute via explicit numeric rounding (Math.round((val + Number.EPSILON) * 100) / 100) ensuring fiscal precision. |
| 11 | `STATUS_WORKFLOW` | Are approved or locked Physical Stock Audit Count records protected against unauthorized edits? | **`WORKS`** | HIGH | Approved records display read-only badges and lock save/update buttons; backend enforces authorization checks. |
| 12 | `ROLE_PERMISSIONS` | Can unauthorized staff (e.g. Cashier or Guest) access or delete Physical Stock Audit Count? | **`BLOCKED_BY_DESIGN`** | HIGH | Screen Rights and RBAC middleware intercept unauthorized HTTP requests and return 403 Forbidden; UI elements are hidden. |
| 13 | `LINKED_PAGES_IMPACT` | Does updating or altering Physical Stock Audit Count correctly reflect on downstream modules and financial ledgers? | **`WORKS`** | MEDIUM | Changes propagate via shared foreign keys and database joins, immediately updating relevant accounting statements. |
| 14 | `UNEXPECTED_BEHAVIOR` | What happens if the user rapidly double-clicks the save button or refreshes during Physical Stock Audit Count submission? | **`WORKS`** | HIGH | Submit button disables immediately (isSubmitting = true), preventing duplicate inserts or race condition double-postings. |
| 15 | `CONCURRENCY` | What happens if two operators edit the same Physical Stock Audit Count record simultaneously? | **`NOT_HANDLED`** | MEDIUM | Last write wins; the final save overwrites earlier edits without optimistic locking version check. |
| 16 | `LARGE_DATA_PERF` | Can the page load and paginate smoothly when Physical Stock Audit Count dataset exceeds 10,000+ entries? | **`WORKS`** | MEDIUM | SQL query applies LIMIT and OFFSET pagination; frontend renders pages in chunks of 15-50 records with responsive loading state. |
| 17 | `LEGACY_NULL_DATA` | How does Physical Stock Audit Count render if legacy records contain NULL foreign keys or missing optional columns? | **`WORKS`** | LOW | Optional chaining (?.) and COALESCE/nullish coalescing (|| "") provide fallback defaults, preventing undefined runtime errors. |
