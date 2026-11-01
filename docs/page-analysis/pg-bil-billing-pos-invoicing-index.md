# Billing & POS Invoicing (PG-BIL) - Page Analysis & Code Scope Index

**Page Name:** Billing & POS Invoicing  
**Page Code:** `PG-BIL`  
**Module:** Sales, Billing & Pricing  
**Route Path:** `/billing`  
**Index Status:** `BUILT_UNCONFIRMED`  
**Total Mapped Files:** 5  
**Total Mapped Code Lines:** 2226  
**Total Scenarios Tested:** 17  
**Generated At:** 2026-10-22T13:30:30.594Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | SHA-256 Signature | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/Billing/Billing.jsx` | UI | 1546 | 74.6 KB | `718d886e3581ca93...` | Page Exclusive |
| **SHARED** | `backend/routes/billRoutes.cjs` | API | 10 | 0.3 KB | `09e80c545078c81c...` | Shared across modules |
| **SHARED** | `frontend/src/api/client.js` | API | 70 | 2.3 KB | `27476806c462a365...` | Shared across modules |
| **SHARED** | `backend/controllers/billController.cjs` | SERVICE | 55 | 2.0 KB | `9839daf8ac60bafd...` | Shared across modules |
| **SHARED** | `backend/models/billModel.cjs` | SQL_PROC | 545 | 25.8 KB | `6b3382289d950fbf...` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Billing & POS Invoicing - Billing.jsx | `ComponentRoot` | L1–L150 | **CORE** | `EDITABLE` |
| `API` | Billing & POS Invoicing - client.js | `Handler` | L1–L70 | **SHARED** | `READ_ONLY` |
| `API` | Billing & POS Invoicing - billRoutes.cjs | `Handler` | L1–L10 | **SHARED** | `READ_ONLY` |
| `API` | Billing & POS Invoicing - billController.cjs | `Handler` | L1–L55 | **SHARED** | `READ_ONLY` |
| `API` | Billing & POS Invoicing - billModel.cjs | `Handler` | L1–L150 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **bill_items** (TABLE): `Columns: id bigint(20), uid char(36), bill_uid char(36), stock_uid char(36), pieces int(11), rate_per_piece decimal(12,2), line_amount decimal(12,2), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime, is_home_bill tinyint(1)`
- **bill_master** (TABLE): `Columns: id bigint(20), uid char(36), customer_uid char(36), total_amount decimal(12,2), discount decimal(12,2), net_amount decimal(12,2), cgst_percent decimal(5,2), sgst_percent decimal(5,2), igst_percent decimal(5,2), cgst_amount decimal(12,2), sgst_amount decimal(12,2), igst_amount decimal(12,2), tax_amount decimal(12,2), grand_total decimal(12,2), is_credit tinyint(1), due_amount decimal(12,2), due_date date, due_narration varchar(255), credit_status varchar(20), is_home_bill tinyint(1), prebook_code varchar(32), advance_uid char(36), advance_amount decimal(12,2), order_uid varchar(36), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **customer_master** (TABLE): `Columns: id bigint(20), uid char(36), customer_name varchar(100), mobile_number char(10), email varchar(120), address varchar(255), pincode varchar(10), state varchar(100), city varchar(100), area varchar(100), country varchar(100), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **payment_mode_master** (TABLE): `Columns: id bigint(20), uid char(36), mode_name varchar(100), mode_code varchar(50), is_bank_linked tinyint(1), is_cash tinyint(1), is_active tinyint(1), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **stock_master** (TABLE): `Columns: id bigint(20), uid char(36), design_number int(11), image_filename varchar(255), gallery_images longtext, size_uid char(36), product_name_uid char(36), design_name_uid char(36), selling_price_per_piece decimal(12,2), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`

---

## 4. 17-Category Behavioral Scenarios & Real-Code Status (`brain_scenarios`)

| # | Category | Scenario Question | Real Code Status | Risk | Expected Behavior / What Happens |
|---|---|---|---|---|---|
| 1 | `CREATE_VALIDATION` | Can user create a new Counter POS Invoice with complete valid inputs? | **`WORKS`** | LOW | Form validates client-side, submits to backend, verifies mandatory fields, inserts into database, and returns 201 Created. |
| 2 | `CREATE_VALIDATION` | Can user submit an empty Counter POS Invoice or omit mandatory fields? | **`BLOCKED_BY_DESIGN`** | LOW | Frontend highlights missing fields in red toast/alert and blocks request. Backend validates payload and returns 400 Bad Request if bypassed. |
| 3 | `CREATE_VALIDATION` | Can user submit duplicate records or identical unique keys for Counter POS Invoice? | **`BLOCKED_BY_DESIGN`** | MEDIUM | System rejects duplicate identifier with HTTP 409 Conflict or Unique Constraint error and shows duplicate warning toast. |
| 4 | `UPDATE_INTEGRITY` | Can user edit editable fields of Counter POS Invoice after transactions or dependencies exist? | **`WORKS`** | LOW | Editable description, secondary parameters, and notes are updated; immutable primary keys and accounting postings remain locked. |
| 5 | `DELETE_BLOCKERS` | Can user delete a Counter POS Invoice that is actively referenced in child bills, ledgers, or transactions? | **`BLOCKED_BY_DESIGN`** | HIGH | Deletion is blocked by foreign key or dependency check; server returns 400 with message stating record is linked to existing transactions. |
| 6 | `DELETE_BLOCKERS` | Can user delete an unused/unreferenced Counter POS Invoice? | **`WORKS`** | LOW | Record is soft-deleted by setting delete_datetime = NOW(); unreferenced data is safely archived from active lists. |
| 7 | `ACTIVE_DEACTIVE_DEFAULT` | Can user deactivate Counter POS Invoice and does it disappear from new transaction dropdowns while remaining in historical reports? | **`WORKS`** | LOW | Status/is_active is toggled; active dropdown queries filter it out (is_active = 1), but historical joins display the original record. |
| 8 | `SEARCH_FILTER_SORT` | Can user search and filter Counter POS Invoice by partial keyword and case-insensitively? | **`WORKS`** | LOW | Search input matches lowercase/uppercase substrings across name, code, and keywords in real-time or debounced queries. |
| 9 | `SEARCH_FILTER_SORT` | What happens when search query for Counter POS Invoice yields zero matching records? | **`WORKS`** | LOW | Empty state illustration renders with "No records found" message without crashing or breaking table layout. |
| 10 | `CALCULATIONS_MATH` | Are calculations, numeric quantities, and currency amounts for Counter POS Invoice rounded to exact 2 decimal places with zero precision loss? | **`WORKS`** | MEDIUM | Math calculations execute via explicit numeric rounding (Math.round((val + Number.EPSILON) * 100) / 100) ensuring fiscal precision. |
| 11 | `STATUS_WORKFLOW` | Are approved or locked Counter POS Invoice records protected against unauthorized edits? | **`WORKS`** | HIGH | Approved records display read-only badges and lock save/update buttons; backend enforces authorization checks. |
| 12 | `ROLE_PERMISSIONS` | Can unauthorized staff (e.g. Cashier or Guest) access or delete Counter POS Invoice? | **`BLOCKED_BY_DESIGN`** | HIGH | Screen Rights and RBAC middleware intercept unauthorized HTTP requests and return 403 Forbidden; UI elements are hidden. |
| 13 | `LINKED_PAGES_IMPACT` | Does updating or altering Counter POS Invoice correctly reflect on downstream modules and financial ledgers? | **`WORKS`** | MEDIUM | Changes propagate via shared foreign keys and database joins, immediately updating relevant accounting statements. |
| 14 | `UNEXPECTED_BEHAVIOR` | What happens if the user rapidly double-clicks the save button or refreshes during Counter POS Invoice submission? | **`WORKS`** | HIGH | Submit button disables immediately (isSubmitting = true), preventing duplicate inserts or race condition double-postings. |
| 15 | `CONCURRENCY` | What happens if two operators edit the same Counter POS Invoice record simultaneously? | **`NOT_HANDLED`** | MEDIUM | Last write wins; the final save overwrites earlier edits without optimistic locking version check. |
| 16 | `LARGE_DATA_PERF` | Can the page load and paginate smoothly when Counter POS Invoice dataset exceeds 10,000+ entries? | **`WORKS`** | MEDIUM | SQL query applies LIMIT and OFFSET pagination; frontend renders pages in chunks of 15-50 records with responsive loading state. |
| 17 | `LEGACY_NULL_DATA` | How does Counter POS Invoice render if legacy records contain NULL foreign keys or missing optional columns? | **`WORKS`** | LOW | Optional chaining (?.) and COALESCE/nullish coalescing (|| "") provide fallback defaults, preventing undefined runtime errors. |
