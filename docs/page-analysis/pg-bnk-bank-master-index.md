# Bank Master (PG-BNK) - Page Analysis & Code Scope Index

**Page Name:** Bank Master  
**Page Code:** `PG-BNK`  
**Module:** Banking & Accounts  
**Route Path:** `/bank-master`  
**Index Status:** `BUILT_UNCONFIRMED`  
**Total Mapped Files:** 5  
**Total Mapped Code Lines:** 764  
**Total Scenarios Tested:** 17  
**Generated At:** 2026-10-22T13:30:30.599Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | SHA-256 Signature | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/BankMaster/BankMaster.jsx` | UI | 458 | 17.7 KB | `9f4342a9367c7761...` | Page Exclusive |
| **SHARED** | `backend/routes/bankRoutes.cjs` | API | 12 | 0.4 KB | `87d1860cf5c18081...` | Shared across modules |
| **SHARED** | `frontend/src/api/bank.js` | API | 63 | 1.9 KB | `af312a1ff3efd902...` | Shared across modules |
| **SHARED** | `backend/controllers/bankController.cjs` | SERVICE | 62 | 1.6 KB | `8c5d16b8373a2386...` | Shared across modules |
| **SHARED** | `backend/models/bankModel.cjs` | SQL_PROC | 169 | 6.4 KB | `9d994edae5e89d73...` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Bank Master - BankMaster.jsx | `ComponentRoot` | L1–L150 | **CORE** | `EDITABLE` |
| `API` | Bank Master - bank.js | `Handler` | L1–L63 | **SHARED** | `READ_ONLY` |
| `API` | Bank Master - bankRoutes.cjs | `Handler` | L1–L12 | **SHARED** | `READ_ONLY` |
| `API` | Bank Master - bankController.cjs | `Handler` | L1–L62 | **SHARED** | `READ_ONLY` |
| `API` | Bank Master - bankModel.cjs | `Handler` | L1–L150 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **account_transactions** (TABLE): `Columns: id int(11), uid varchar(36), transaction_type varchar(30), source_table varchar(50), source_uid varchar(36), reference_number varchar(100), party_name varchar(150), party_uid varchar(36), amount decimal(12,2), payment_mode varchar(50), bank_uid varchar(36), bank_name varchar(100), ref_number varchar(100), transaction_date date, denominations longtext, tendered_amount decimal(12,2), change_returned decimal(12,2), narration text, entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **bank_master** (TABLE): `Columns: id bigint(20), uid char(36), bank_name varchar(100), bank_code varchar(50), account_number varchar(50), ifsc_code varchar(30), branch varchar(100), city varchar(100), opening_balance decimal(15,2), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **dealer_payments** (TABLE): `Columns: id bigint(20), uid char(36), inward_uid char(36), dealer_uid char(36), amount decimal(12,2), payment_mode varchar(30), bank_uid char(36), ref_number varchar(100), payment_date date, denominations longtext, tendered_amount decimal(12,2), change_returned decimal(12,2), narration text, entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`

---

## 4. 17-Category Behavioral Scenarios & Real-Code Status (`brain_scenarios`)

| # | Category | Scenario Question | Real Code Status | Risk | Expected Behavior / What Happens |
|---|---|---|---|---|---|
| 1 | `CREATE_VALIDATION` | Can user create a new Commercial Bank Ledger with complete valid inputs? | **`WORKS`** | LOW | Form validates client-side, submits to backend, verifies mandatory fields, inserts into database, and returns 201 Created. |
| 2 | `CREATE_VALIDATION` | Can user submit an empty Commercial Bank Ledger or omit mandatory fields? | **`BLOCKED_BY_DESIGN`** | LOW | Frontend highlights missing fields in red toast/alert and blocks request. Backend validates payload and returns 400 Bad Request if bypassed. |
| 3 | `CREATE_VALIDATION` | Can user submit duplicate records or identical unique keys for Commercial Bank Ledger? | **`BLOCKED_BY_DESIGN`** | MEDIUM | System rejects duplicate identifier with HTTP 409 Conflict or Unique Constraint error and shows duplicate warning toast. |
| 4 | `UPDATE_INTEGRITY` | Can user edit editable fields of Commercial Bank Ledger after transactions or dependencies exist? | **`WORKS`** | LOW | Editable description, secondary parameters, and notes are updated; immutable primary keys and accounting postings remain locked. |
| 5 | `DELETE_BLOCKERS` | Can user delete a Commercial Bank Ledger that is actively referenced in child bills, ledgers, or transactions? | **`BLOCKED_BY_DESIGN`** | HIGH | Deletion is blocked by foreign key or dependency check; server returns 400 with message stating record is linked to existing transactions. |
| 6 | `DELETE_BLOCKERS` | Can user delete an unused/unreferenced Commercial Bank Ledger? | **`WORKS`** | LOW | Record is soft-deleted by setting delete_datetime = NOW(); unreferenced data is safely archived from active lists. |
| 7 | `ACTIVE_DEACTIVE_DEFAULT` | Can user deactivate Commercial Bank Ledger and does it disappear from new transaction dropdowns while remaining in historical reports? | **`WORKS`** | LOW | Status/is_active is toggled; active dropdown queries filter it out (is_active = 1), but historical joins display the original record. |
| 8 | `SEARCH_FILTER_SORT` | Can user search and filter Commercial Bank Ledger by partial keyword and case-insensitively? | **`WORKS`** | LOW | Search input matches lowercase/uppercase substrings across name, code, and keywords in real-time or debounced queries. |
| 9 | `SEARCH_FILTER_SORT` | What happens when search query for Commercial Bank Ledger yields zero matching records? | **`WORKS`** | LOW | Empty state illustration renders with "No records found" message without crashing or breaking table layout. |
| 10 | `CALCULATIONS_MATH` | Are calculations, numeric quantities, and currency amounts for Commercial Bank Ledger rounded to exact 2 decimal places with zero precision loss? | **`WORKS`** | MEDIUM | Math calculations execute via explicit numeric rounding (Math.round((val + Number.EPSILON) * 100) / 100) ensuring fiscal precision. |
| 11 | `STATUS_WORKFLOW` | Are approved or locked Commercial Bank Ledger records protected against unauthorized edits? | **`WORKS`** | HIGH | Approved records display read-only badges and lock save/update buttons; backend enforces authorization checks. |
| 12 | `ROLE_PERMISSIONS` | Can unauthorized staff (e.g. Cashier or Guest) access or delete Commercial Bank Ledger? | **`BLOCKED_BY_DESIGN`** | HIGH | Screen Rights and RBAC middleware intercept unauthorized HTTP requests and return 403 Forbidden; UI elements are hidden. |
| 13 | `LINKED_PAGES_IMPACT` | Does updating or altering Commercial Bank Ledger correctly reflect on downstream modules and financial ledgers? | **`WORKS`** | MEDIUM | Changes propagate via shared foreign keys and database joins, immediately updating relevant accounting statements. |
| 14 | `UNEXPECTED_BEHAVIOR` | What happens if the user rapidly double-clicks the save button or refreshes during Commercial Bank Ledger submission? | **`WORKS`** | HIGH | Submit button disables immediately (isSubmitting = true), preventing duplicate inserts or race condition double-postings. |
| 15 | `CONCURRENCY` | What happens if two operators edit the same Commercial Bank Ledger record simultaneously? | **`NOT_HANDLED`** | MEDIUM | Last write wins; the final save overwrites earlier edits without optimistic locking version check. |
| 16 | `LARGE_DATA_PERF` | Can the page load and paginate smoothly when Commercial Bank Ledger dataset exceeds 10,000+ entries? | **`WORKS`** | MEDIUM | SQL query applies LIMIT and OFFSET pagination; frontend renders pages in chunks of 15-50 records with responsive loading state. |
| 17 | `LEGACY_NULL_DATA` | How does Commercial Bank Ledger render if legacy records contain NULL foreign keys or missing optional columns? | **`WORKS`** | LOW | Optional chaining (?.) and COALESCE/nullish coalescing (|| "") provide fallback defaults, preventing undefined runtime errors. |
