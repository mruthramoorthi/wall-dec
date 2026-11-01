# Rate Master (PG-RAT) - Page Analysis & Code Scope Index

**Page Name:** Rate Master  
**Page Code:** `PG-RAT`  
**Module:** Sales, Billing & Pricing  
**Route Path:** `/rate-master`  
**Index Status:** `BUILT_UNCONFIRMED`  
**Total Mapped Files:** 5  
**Total Mapped Code Lines:** 1143  
**Total Scenarios Tested:** 17  
**Generated At:** 2026-10-22T13:30:30.696Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | SHA-256 Signature | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/RateMaster/RateMaster.jsx` | UI | 951 | 38.6 KB | `8b6137ddcb346e25...` | Page Exclusive |
| **SHARED** | `backend/routes/rateMasterRoutes.cjs` | API | 7 | 0.2 KB | `e7156e64317e0cce...` | Shared across modules |
| **SHARED** | `frontend/src/api/client.js` | API | 70 | 2.3 KB | `27476806c462a365...` | Shared across modules |
| **SHARED** | `backend/controllers/rateMasterController.cjs` | SERVICE | 23 | 0.8 KB | `ca65981f3d4f889a...` | Shared across modules |
| **SHARED** | `backend/models/rateMasterModel.cjs` | SQL_PROC | 92 | 3.1 KB | `e3e2fa8a5ec5cd63...` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Rate Master - RateMaster.jsx | `ComponentRoot` | L1–L150 | **CORE** | `EDITABLE` |
| `API` | Rate Master - client.js | `Handler` | L1–L70 | **SHARED** | `READ_ONLY` |
| `API` | Rate Master - rateMasterRoutes.cjs | `Handler` | L1–L7 | **SHARED** | `READ_ONLY` |
| `API` | Rate Master - rateMasterController.cjs | `Handler` | L1–L23 | **SHARED** | `READ_ONLY` |
| `API` | Rate Master - rateMasterModel.cjs | `Handler` | L1–L92 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **design_name_master** (TABLE): `Columns: id bigint(20), uid char(36), design_name varchar(150), design_code varchar(100), product_name_uid char(36), color_tone varchar(100), description text, is_active tinyint(1), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **product_name_master** (TABLE): `Columns: id bigint(20), uid char(36), product_name varchar(150), product_code varchar(50), hsn_code varchar(50), description text, is_active tinyint(1), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **size_master** (TABLE): `Columns: id bigint(20), uid char(36), width_ft decimal(8,2), height_ft decimal(8,2), thickness_mm decimal(8,2), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **stock_master** (TABLE): `Columns: id bigint(20), uid char(36), design_number int(11), image_filename varchar(255), gallery_images longtext, size_uid char(36), product_name_uid char(36), design_name_uid char(36), selling_price_per_piece decimal(12,2), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`

---

## 4. 17-Category Behavioral Scenarios & Real-Code Status (`brain_scenarios`)

| # | Category | Scenario Question | Real Code Status | Risk | Expected Behavior / What Happens |
|---|---|---|---|---|---|
| 1 | `CREATE_VALIDATION` | Can user create a new Variant Matrix Price with complete valid inputs? | **`WORKS`** | LOW | Form validates client-side, submits to backend, verifies mandatory fields, inserts into database, and returns 201 Created. |
| 2 | `CREATE_VALIDATION` | Can user submit an empty Variant Matrix Price or omit mandatory fields? | **`BLOCKED_BY_DESIGN`** | LOW | Frontend highlights missing fields in red toast/alert and blocks request. Backend validates payload and returns 400 Bad Request if bypassed. |
| 3 | `CREATE_VALIDATION` | Can user submit duplicate records or identical unique keys for Variant Matrix Price? | **`BLOCKED_BY_DESIGN`** | MEDIUM | System rejects duplicate identifier with HTTP 409 Conflict or Unique Constraint error and shows duplicate warning toast. |
| 4 | `UPDATE_INTEGRITY` | Can user edit editable fields of Variant Matrix Price after transactions or dependencies exist? | **`WORKS`** | LOW | Editable description, secondary parameters, and notes are updated; immutable primary keys and accounting postings remain locked. |
| 5 | `DELETE_BLOCKERS` | Can user delete a Variant Matrix Price that is actively referenced in child bills, ledgers, or transactions? | **`BLOCKED_BY_DESIGN`** | HIGH | Deletion is blocked by foreign key or dependency check; server returns 400 with message stating record is linked to existing transactions. |
| 6 | `DELETE_BLOCKERS` | Can user delete an unused/unreferenced Variant Matrix Price? | **`WORKS`** | LOW | Record is soft-deleted by setting delete_datetime = NOW(); unreferenced data is safely archived from active lists. |
| 7 | `ACTIVE_DEACTIVE_DEFAULT` | Can user deactivate Variant Matrix Price and does it disappear from new transaction dropdowns while remaining in historical reports? | **`WORKS`** | LOW | Status/is_active is toggled; active dropdown queries filter it out (is_active = 1), but historical joins display the original record. |
| 8 | `SEARCH_FILTER_SORT` | Can user search and filter Variant Matrix Price by partial keyword and case-insensitively? | **`WORKS`** | LOW | Search input matches lowercase/uppercase substrings across name, code, and keywords in real-time or debounced queries. |
| 9 | `SEARCH_FILTER_SORT` | What happens when search query for Variant Matrix Price yields zero matching records? | **`WORKS`** | LOW | Empty state illustration renders with "No records found" message without crashing or breaking table layout. |
| 10 | `CALCULATIONS_MATH` | Are calculations, numeric quantities, and currency amounts for Variant Matrix Price rounded to exact 2 decimal places with zero precision loss? | **`WORKS`** | MEDIUM | Math calculations execute via explicit numeric rounding (Math.round((val + Number.EPSILON) * 100) / 100) ensuring fiscal precision. |
| 11 | `STATUS_WORKFLOW` | Are approved or locked Variant Matrix Price records protected against unauthorized edits? | **`WORKS`** | HIGH | Approved records display read-only badges and lock save/update buttons; backend enforces authorization checks. |
| 12 | `ROLE_PERMISSIONS` | Can unauthorized staff (e.g. Cashier or Guest) access or delete Variant Matrix Price? | **`BLOCKED_BY_DESIGN`** | HIGH | Screen Rights and RBAC middleware intercept unauthorized HTTP requests and return 403 Forbidden; UI elements are hidden. |
| 13 | `LINKED_PAGES_IMPACT` | Does updating or altering Variant Matrix Price correctly reflect on downstream modules and financial ledgers? | **`WORKS`** | MEDIUM | Changes propagate via shared foreign keys and database joins, immediately updating relevant accounting statements. |
| 14 | `UNEXPECTED_BEHAVIOR` | What happens if the user rapidly double-clicks the save button or refreshes during Variant Matrix Price submission? | **`WORKS`** | HIGH | Submit button disables immediately (isSubmitting = true), preventing duplicate inserts or race condition double-postings. |
| 15 | `CONCURRENCY` | What happens if two operators edit the same Variant Matrix Price record simultaneously? | **`NOT_HANDLED`** | MEDIUM | Last write wins; the final save overwrites earlier edits without optimistic locking version check. |
| 16 | `LARGE_DATA_PERF` | Can the page load and paginate smoothly when Variant Matrix Price dataset exceeds 10,000+ entries? | **`WORKS`** | MEDIUM | SQL query applies LIMIT and OFFSET pagination; frontend renders pages in chunks of 15-50 records with responsive loading state. |
| 17 | `LEGACY_NULL_DATA` | How does Variant Matrix Price render if legacy records contain NULL foreign keys or missing optional columns? | **`WORKS`** | LOW | Optional chaining (?.) and COALESCE/nullish coalescing (|| "") provide fallback defaults, preventing undefined runtime errors. |
