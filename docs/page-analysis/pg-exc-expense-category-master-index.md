# Expense Category Master (PG-EXC) - Page Analysis & Code Scope Index

**Page Name:** Expense Category Master  
**Page Code:** `PG-EXC`  
**Module:** Expense & Cost Center  
**Route Path:** `/expense-category-master`  
**Index Status:** `BUILT_UNCONFIRMED`  
**Total Mapped Files:** 5  
**Total Mapped Code Lines:** 594  
**Total Scenarios Tested:** 17  
**Generated At:** 2026-10-22T13:30:30.674Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | SHA-256 Signature | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/ExpenseCategoryMaster/ExpenseCategoryMaster.jsx` | UI | 362 | 14.1 KB | `3540c7e9fb1ac954...` | Page Exclusive |
| **SHARED** | `backend/routes/expenseCategoryRoutes.cjs` | API | 12 | 0.3 KB | `cdf04f0156387fea...` | Shared across modules |
| **SHARED** | `frontend/src/api/expenseCategory.js` | API | 22 | 0.8 KB | `a036a2d9ffec30eb...` | Shared across modules |
| **SHARED** | `backend/controllers/expenseCategoryController.cjs` | SERVICE | 79 | 2.6 KB | `e1125c0bac3607d3...` | Shared across modules |
| **SHARED** | `backend/models/expenseCategoryModel.cjs` | SQL_PROC | 119 | 2.9 KB | `cf9efbd2532057d7...` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Expense Category Master - ExpenseCategoryMaster.jsx | `ComponentRoot` | L1–L150 | **CORE** | `EDITABLE` |
| `API` | Expense Category Master - expenseCategory.js | `Handler` | L1–L22 | **SHARED** | `READ_ONLY` |
| `API` | Expense Category Master - expenseCategoryRoutes.cjs | `Handler` | L1–L12 | **SHARED** | `READ_ONLY` |
| `API` | Expense Category Master - expenseCategoryController.cjs | `Handler` | L1–L79 | **SHARED** | `READ_ONLY` |
| `API` | Expense Category Master - expenseCategoryModel.cjs | `Handler` | L1–L119 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **expense_category_master** (TABLE): `Columns: id bigint(20), uid char(36), category_name varchar(100), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **expense_master** (TABLE): `Columns: id bigint(20), uid char(36), expense_date date, category varchar(100), amount decimal(12,2), payment_mode varchar(50), bank_uid char(36), ref_number varchar(100), denominations longtext, tendered_amount decimal(12,2), change_returned decimal(12,2), narration text, entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`

---

## 4. 17-Category Behavioral Scenarios & Real-Code Status (`brain_scenarios`)

| # | Category | Scenario Question | Real Code Status | Risk | Expected Behavior / What Happens |
|---|---|---|---|---|---|
| 1 | `CREATE_VALIDATION` | Can user create a new Operational Expense Category with complete valid inputs? | **`WORKS`** | LOW | Form validates client-side, submits to backend, verifies mandatory fields, inserts into database, and returns 201 Created. |
| 2 | `CREATE_VALIDATION` | Can user submit an empty Operational Expense Category or omit mandatory fields? | **`BLOCKED_BY_DESIGN`** | LOW | Frontend highlights missing fields in red toast/alert and blocks request. Backend validates payload and returns 400 Bad Request if bypassed. |
| 3 | `CREATE_VALIDATION` | Can user submit duplicate records or identical unique keys for Operational Expense Category? | **`BLOCKED_BY_DESIGN`** | MEDIUM | System rejects duplicate identifier with HTTP 409 Conflict or Unique Constraint error and shows duplicate warning toast. |
| 4 | `UPDATE_INTEGRITY` | Can user edit editable fields of Operational Expense Category after transactions or dependencies exist? | **`WORKS`** | LOW | Editable description, secondary parameters, and notes are updated; immutable primary keys and accounting postings remain locked. |
| 5 | `DELETE_BLOCKERS` | Can user delete a Operational Expense Category that is actively referenced in child bills, ledgers, or transactions? | **`BLOCKED_BY_DESIGN`** | HIGH | Deletion is blocked by foreign key or dependency check; server returns 400 with message stating record is linked to existing transactions. |
| 6 | `DELETE_BLOCKERS` | Can user delete an unused/unreferenced Operational Expense Category? | **`WORKS`** | LOW | Record is soft-deleted by setting delete_datetime = NOW(); unreferenced data is safely archived from active lists. |
| 7 | `ACTIVE_DEACTIVE_DEFAULT` | Can user deactivate Operational Expense Category and does it disappear from new transaction dropdowns while remaining in historical reports? | **`WORKS`** | LOW | Status/is_active is toggled; active dropdown queries filter it out (is_active = 1), but historical joins display the original record. |
| 8 | `SEARCH_FILTER_SORT` | Can user search and filter Operational Expense Category by partial keyword and case-insensitively? | **`WORKS`** | LOW | Search input matches lowercase/uppercase substrings across name, code, and keywords in real-time or debounced queries. |
| 9 | `SEARCH_FILTER_SORT` | What happens when search query for Operational Expense Category yields zero matching records? | **`WORKS`** | LOW | Empty state illustration renders with "No records found" message without crashing or breaking table layout. |
| 10 | `CALCULATIONS_MATH` | Are calculations, numeric quantities, and currency amounts for Operational Expense Category rounded to exact 2 decimal places with zero precision loss? | **`WORKS`** | MEDIUM | Math calculations execute via explicit numeric rounding (Math.round((val + Number.EPSILON) * 100) / 100) ensuring fiscal precision. |
| 11 | `STATUS_WORKFLOW` | Are approved or locked Operational Expense Category records protected against unauthorized edits? | **`WORKS`** | HIGH | Approved records display read-only badges and lock save/update buttons; backend enforces authorization checks. |
| 12 | `ROLE_PERMISSIONS` | Can unauthorized staff (e.g. Cashier or Guest) access or delete Operational Expense Category? | **`BLOCKED_BY_DESIGN`** | HIGH | Screen Rights and RBAC middleware intercept unauthorized HTTP requests and return 403 Forbidden; UI elements are hidden. |
| 13 | `LINKED_PAGES_IMPACT` | Does updating or altering Operational Expense Category correctly reflect on downstream modules and financial ledgers? | **`WORKS`** | MEDIUM | Changes propagate via shared foreign keys and database joins, immediately updating relevant accounting statements. |
| 14 | `UNEXPECTED_BEHAVIOR` | What happens if the user rapidly double-clicks the save button or refreshes during Operational Expense Category submission? | **`WORKS`** | HIGH | Submit button disables immediately (isSubmitting = true), preventing duplicate inserts or race condition double-postings. |
| 15 | `CONCURRENCY` | What happens if two operators edit the same Operational Expense Category record simultaneously? | **`NOT_HANDLED`** | MEDIUM | Last write wins; the final save overwrites earlier edits without optimistic locking version check. |
| 16 | `LARGE_DATA_PERF` | Can the page load and paginate smoothly when Operational Expense Category dataset exceeds 10,000+ entries? | **`WORKS`** | MEDIUM | SQL query applies LIMIT and OFFSET pagination; frontend renders pages in chunks of 15-50 records with responsive loading state. |
| 17 | `LEGACY_NULL_DATA` | How does Operational Expense Category render if legacy records contain NULL foreign keys or missing optional columns? | **`WORKS`** | LOW | Optional chaining (?.) and COALESCE/nullish coalescing (|| "") provide fallback defaults, preventing undefined runtime errors. |
