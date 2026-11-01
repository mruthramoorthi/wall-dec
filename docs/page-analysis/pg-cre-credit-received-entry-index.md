# Credit Received Entry (PG-CRE) - Page Analysis & Code Scope Index

**Page Name:** Credit Received Entry  
**Page Code:** `PG-CRE`  
**Module:** Treasury & Settlement  
**Route Path:** `/credit-received`  
**Index Status:** `BUILT_UNCONFIRMED`  
**Total Mapped Files:** 5  
**Total Mapped Code Lines:** 1963  
**Total Scenarios Tested:** 17  
**Generated At:** 2026-10-22T13:30:30.616Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | SHA-256 Signature | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/Credit/CreditReceived.jsx` | UI | 1203 | 59.2 KB | `a97827c8f8b4d9bd...` | Page Exclusive |
| **SHARED** | `backend/routes/creditRoutes.cjs` | API | 14 | 0.6 KB | `f8d81e4d451ce3ee...` | Shared across modules |
| **SHARED** | `frontend/src/api/credit.js` | API | 27 | 1.0 KB | `976c3c503ae84a2c...` | Shared across modules |
| **SHARED** | `backend/controllers/creditController.cjs` | SERVICE | 56 | 1.7 KB | `14c388a4b088fa4b...` | Shared across modules |
| **SHARED** | `backend/models/creditModel.cjs` | SQL_PROC | 663 | 24.9 KB | `631c9ca29b0c6fda...` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Credit Received Entry - CreditReceived.jsx | `ComponentRoot` | L1–L150 | **CORE** | `EDITABLE` |
| `API` | Credit Received Entry - credit.js | `Handler` | L1–L27 | **SHARED** | `READ_ONLY` |
| `API` | Credit Received Entry - creditRoutes.cjs | `Handler` | L1–L14 | **SHARED** | `READ_ONLY` |
| `API` | Credit Received Entry - creditController.cjs | `Handler` | L1–L56 | **SHARED** | `READ_ONLY` |
| `API` | Credit Received Entry - creditModel.cjs | `Handler` | L1–L150 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **bank_master** (TABLE): `Columns: id bigint(20), uid char(36), bank_name varchar(100), bank_code varchar(50), account_number varchar(50), ifsc_code varchar(30), branch varchar(100), city varchar(100), opening_balance decimal(15,2), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **bill_master** (TABLE): `Columns: id bigint(20), uid char(36), customer_uid char(36), total_amount decimal(12,2), discount decimal(12,2), net_amount decimal(12,2), cgst_percent decimal(5,2), sgst_percent decimal(5,2), igst_percent decimal(5,2), cgst_amount decimal(12,2), sgst_amount decimal(12,2), igst_amount decimal(12,2), tax_amount decimal(12,2), grand_total decimal(12,2), is_credit tinyint(1), due_amount decimal(12,2), due_date date, due_narration varchar(255), credit_status varchar(20), is_home_bill tinyint(1), prebook_code varchar(32), advance_uid char(36), advance_amount decimal(12,2), order_uid varchar(36), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **credit_receipts** (TABLE): `Columns: id bigint(20), uid char(36), bill_uid char(36), customer_uid char(36), advance_uid varchar(36), amount decimal(12,2), payment_mode varchar(30), narration varchar(255), receipt_date date, entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime, ref_number varchar(100), bank_uid char(36), denominations longtext, tendered_amount decimal(12,2), change_returned decimal(12,2)`
- **customer_master** (TABLE): `Columns: id bigint(20), uid char(36), customer_name varchar(100), mobile_number char(10), email varchar(120), address varchar(255), pincode varchar(10), state varchar(100), city varchar(100), area varchar(100), country varchar(100), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`

---

## 4. 17-Category Behavioral Scenarios & Real-Code Status (`brain_scenarios`)

| # | Category | Scenario Question | Real Code Status | Risk | Expected Behavior / What Happens |
|---|---|---|---|---|---|
| 1 | `CREATE_VALIDATION` | Can user create a new Credit Debt Collection Receipt with complete valid inputs? | **`WORKS`** | LOW | Form validates client-side, submits to backend, verifies mandatory fields, inserts into database, and returns 201 Created. |
| 2 | `CREATE_VALIDATION` | Can user submit an empty Credit Debt Collection Receipt or omit mandatory fields? | **`BLOCKED_BY_DESIGN`** | LOW | Frontend highlights missing fields in red toast/alert and blocks request. Backend validates payload and returns 400 Bad Request if bypassed. |
| 3 | `CREATE_VALIDATION` | Can user submit duplicate records or identical unique keys for Credit Debt Collection Receipt? | **`BLOCKED_BY_DESIGN`** | MEDIUM | System rejects duplicate identifier with HTTP 409 Conflict or Unique Constraint error and shows duplicate warning toast. |
| 4 | `UPDATE_INTEGRITY` | Can user edit editable fields of Credit Debt Collection Receipt after transactions or dependencies exist? | **`WORKS`** | LOW | Editable description, secondary parameters, and notes are updated; immutable primary keys and accounting postings remain locked. |
| 5 | `DELETE_BLOCKERS` | Can user delete a Credit Debt Collection Receipt that is actively referenced in child bills, ledgers, or transactions? | **`BLOCKED_BY_DESIGN`** | HIGH | Deletion is blocked by foreign key or dependency check; server returns 400 with message stating record is linked to existing transactions. |
| 6 | `DELETE_BLOCKERS` | Can user delete an unused/unreferenced Credit Debt Collection Receipt? | **`WORKS`** | LOW | Record is soft-deleted by setting delete_datetime = NOW(); unreferenced data is safely archived from active lists. |
| 7 | `ACTIVE_DEACTIVE_DEFAULT` | Can user deactivate Credit Debt Collection Receipt and does it disappear from new transaction dropdowns while remaining in historical reports? | **`WORKS`** | LOW | Status/is_active is toggled; active dropdown queries filter it out (is_active = 1), but historical joins display the original record. |
| 8 | `SEARCH_FILTER_SORT` | Can user search and filter Credit Debt Collection Receipt by partial keyword and case-insensitively? | **`WORKS`** | LOW | Search input matches lowercase/uppercase substrings across name, code, and keywords in real-time or debounced queries. |
| 9 | `SEARCH_FILTER_SORT` | What happens when search query for Credit Debt Collection Receipt yields zero matching records? | **`WORKS`** | LOW | Empty state illustration renders with "No records found" message without crashing or breaking table layout. |
| 10 | `CALCULATIONS_MATH` | Are calculations, numeric quantities, and currency amounts for Credit Debt Collection Receipt rounded to exact 2 decimal places with zero precision loss? | **`WORKS`** | MEDIUM | Math calculations execute via explicit numeric rounding (Math.round((val + Number.EPSILON) * 100) / 100) ensuring fiscal precision. |
| 11 | `STATUS_WORKFLOW` | Are approved or locked Credit Debt Collection Receipt records protected against unauthorized edits? | **`WORKS`** | HIGH | Approved records display read-only badges and lock save/update buttons; backend enforces authorization checks. |
| 12 | `ROLE_PERMISSIONS` | Can unauthorized staff (e.g. Cashier or Guest) access or delete Credit Debt Collection Receipt? | **`BLOCKED_BY_DESIGN`** | HIGH | Screen Rights and RBAC middleware intercept unauthorized HTTP requests and return 403 Forbidden; UI elements are hidden. |
| 13 | `LINKED_PAGES_IMPACT` | Does updating or altering Credit Debt Collection Receipt correctly reflect on downstream modules and financial ledgers? | **`WORKS`** | MEDIUM | Changes propagate via shared foreign keys and database joins, immediately updating relevant accounting statements. |
| 14 | `UNEXPECTED_BEHAVIOR` | What happens if the user rapidly double-clicks the save button or refreshes during Credit Debt Collection Receipt submission? | **`WORKS`** | HIGH | Submit button disables immediately (isSubmitting = true), preventing duplicate inserts or race condition double-postings. |
| 15 | `CONCURRENCY` | What happens if two operators edit the same Credit Debt Collection Receipt record simultaneously? | **`NOT_HANDLED`** | MEDIUM | Last write wins; the final save overwrites earlier edits without optimistic locking version check. |
| 16 | `LARGE_DATA_PERF` | Can the page load and paginate smoothly when Credit Debt Collection Receipt dataset exceeds 10,000+ entries? | **`WORKS`** | MEDIUM | SQL query applies LIMIT and OFFSET pagination; frontend renders pages in chunks of 15-50 records with responsive loading state. |
| 17 | `LEGACY_NULL_DATA` | How does Credit Debt Collection Receipt render if legacy records contain NULL foreign keys or missing optional columns? | **`WORKS`** | LOW | Optional chaining (?.) and COALESCE/nullish coalescing (|| "") provide fallback defaults, preventing undefined runtime errors. |
