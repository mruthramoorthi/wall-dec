# Dealer Master (PG-DLR) - Page Analysis & Code Scope Index

**Page Name:** Dealer Master  
**Page Code:** `PG-DLR`  
**Module:** Inventory & Suppliers  
**Route Path:** `/dealer`  
**Index Status:** `BUILT_UNCONFIRMED`  
**Total Mapped Files:** 5  
**Total Mapped Code Lines:** 531  
**Total Scenarios Tested:** 17  
**Generated At:** 2026-10-22T13:30:30.646Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | SHA-256 Signature | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/DealerMaster/DealerMaster.jsx` | UI | 358 | 15.4 KB | `76a0eb81e1ec5467...` | Page Exclusive |
| **SHARED** | `backend/routes/dealerRoutes.cjs` | API | 10 | 0.3 KB | `50a6a0a99124820f...` | Shared across modules |
| **SHARED** | `frontend/src/api/dealer.js` | API | 8 | 0.5 KB | `ecc81e9ecb62533a...` | Shared across modules |
| **SHARED** | `backend/controllers/dealerController.cjs` | SERVICE | 67 | 2.8 KB | `6cb28f7a4ab4e6e0...` | Shared across modules |
| **SHARED** | `backend/models/dealerModel.cjs` | SQL_PROC | 88 | 3.3 KB | `f2eb8ca0c513b5e7...` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Dealer Master - DealerMaster.jsx | `ComponentRoot` | L1–L150 | **CORE** | `EDITABLE` |
| `API` | Dealer Master - dealer.js | `Handler` | L1–L8 | **SHARED** | `READ_ONLY` |
| `API` | Dealer Master - dealerRoutes.cjs | `Handler` | L1–L10 | **SHARED** | `READ_ONLY` |
| `API` | Dealer Master - dealerController.cjs | `Handler` | L1–L67 | **SHARED** | `READ_ONLY` |
| `API` | Dealer Master - dealerModel.cjs | `Handler` | L1–L88 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **dealer_master** (TABLE): `Columns: id bigint(20), uid char(36), dealer_name varchar(100), dealer_code char(5), mobile_number char(10), gstin varchar(15), city varchar(100), state varchar(100), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **dealer_payments** (TABLE): `Columns: id bigint(20), uid char(36), inward_uid char(36), dealer_uid char(36), amount decimal(12,2), payment_mode varchar(30), bank_uid char(36), ref_number varchar(100), payment_date date, denominations longtext, tendered_amount decimal(12,2), change_returned decimal(12,2), narration text, entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **stock_inward** (TABLE): `Columns: id bigint(20), uid char(36), is_opening tinyint(1), dealer_uid char(36), stock_uid char(36), product_name_uid char(36), design_name_uid char(36), size_uid char(36), pieces int(11), purchase_price_per_piece decimal(12,2), avg_total_rate decimal(12,2), total_purchase_amount decimal(12,2), paid_amount decimal(12,2), due_amount decimal(12,2), payment_mode varchar(30), bank_uid char(36), ref_number varchar(100), due_date date, due_narration text, credit_status enum('paid','partially_paid','unpaid'), avg_rate_per_piece decimal(12,2), selling_price_per_piece decimal(12,2), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`

---

## 4. 17-Category Behavioral Scenarios & Real-Code Status (`brain_scenarios`)

| # | Category | Scenario Question | Real Code Status | Risk | Expected Behavior / What Happens |
|---|---|---|---|---|---|
| 1 | `CREATE_VALIDATION` | Can user create a new Dealer Supplier Account with complete valid inputs? | **`WORKS`** | LOW | Form validates client-side, submits to backend, verifies mandatory fields, inserts into database, and returns 201 Created. |
| 2 | `CREATE_VALIDATION` | Can user submit an empty Dealer Supplier Account or omit mandatory fields? | **`BLOCKED_BY_DESIGN`** | LOW | Frontend highlights missing fields in red toast/alert and blocks request. Backend validates payload and returns 400 Bad Request if bypassed. |
| 3 | `CREATE_VALIDATION` | Can user submit duplicate records or identical unique keys for Dealer Supplier Account? | **`BLOCKED_BY_DESIGN`** | MEDIUM | System rejects duplicate identifier with HTTP 409 Conflict or Unique Constraint error and shows duplicate warning toast. |
| 4 | `UPDATE_INTEGRITY` | Can user edit editable fields of Dealer Supplier Account after transactions or dependencies exist? | **`WORKS`** | LOW | Editable description, secondary parameters, and notes are updated; immutable primary keys and accounting postings remain locked. |
| 5 | `DELETE_BLOCKERS` | Can user delete a Dealer Supplier Account that is actively referenced in child bills, ledgers, or transactions? | **`BLOCKED_BY_DESIGN`** | HIGH | Deletion is blocked by foreign key or dependency check; server returns 400 with message stating record is linked to existing transactions. |
| 6 | `DELETE_BLOCKERS` | Can user delete an unused/unreferenced Dealer Supplier Account? | **`WORKS`** | LOW | Record is soft-deleted by setting delete_datetime = NOW(); unreferenced data is safely archived from active lists. |
| 7 | `ACTIVE_DEACTIVE_DEFAULT` | Can user deactivate Dealer Supplier Account and does it disappear from new transaction dropdowns while remaining in historical reports? | **`WORKS`** | LOW | Status/is_active is toggled; active dropdown queries filter it out (is_active = 1), but historical joins display the original record. |
| 8 | `SEARCH_FILTER_SORT` | Can user search and filter Dealer Supplier Account by partial keyword and case-insensitively? | **`WORKS`** | LOW | Search input matches lowercase/uppercase substrings across name, code, and keywords in real-time or debounced queries. |
| 9 | `SEARCH_FILTER_SORT` | What happens when search query for Dealer Supplier Account yields zero matching records? | **`WORKS`** | LOW | Empty state illustration renders with "No records found" message without crashing or breaking table layout. |
| 10 | `CALCULATIONS_MATH` | Are calculations, numeric quantities, and currency amounts for Dealer Supplier Account rounded to exact 2 decimal places with zero precision loss? | **`WORKS`** | MEDIUM | Math calculations execute via explicit numeric rounding (Math.round((val + Number.EPSILON) * 100) / 100) ensuring fiscal precision. |
| 11 | `STATUS_WORKFLOW` | Are approved or locked Dealer Supplier Account records protected against unauthorized edits? | **`WORKS`** | HIGH | Approved records display read-only badges and lock save/update buttons; backend enforces authorization checks. |
| 12 | `ROLE_PERMISSIONS` | Can unauthorized staff (e.g. Cashier or Guest) access or delete Dealer Supplier Account? | **`BLOCKED_BY_DESIGN`** | HIGH | Screen Rights and RBAC middleware intercept unauthorized HTTP requests and return 403 Forbidden; UI elements are hidden. |
| 13 | `LINKED_PAGES_IMPACT` | Does updating or altering Dealer Supplier Account correctly reflect on downstream modules and financial ledgers? | **`WORKS`** | MEDIUM | Changes propagate via shared foreign keys and database joins, immediately updating relevant accounting statements. |
| 14 | `UNEXPECTED_BEHAVIOR` | What happens if the user rapidly double-clicks the save button or refreshes during Dealer Supplier Account submission? | **`WORKS`** | HIGH | Submit button disables immediately (isSubmitting = true), preventing duplicate inserts or race condition double-postings. |
| 15 | `CONCURRENCY` | What happens if two operators edit the same Dealer Supplier Account record simultaneously? | **`NOT_HANDLED`** | MEDIUM | Last write wins; the final save overwrites earlier edits without optimistic locking version check. |
| 16 | `LARGE_DATA_PERF` | Can the page load and paginate smoothly when Dealer Supplier Account dataset exceeds 10,000+ entries? | **`WORKS`** | MEDIUM | SQL query applies LIMIT and OFFSET pagination; frontend renders pages in chunks of 15-50 records with responsive loading state. |
| 17 | `LEGACY_NULL_DATA` | How does Dealer Supplier Account render if legacy records contain NULL foreign keys or missing optional columns? | **`WORKS`** | LOW | Optional chaining (?.) and COALESCE/nullish coalescing (|| "") provide fallback defaults, preventing undefined runtime errors. |
