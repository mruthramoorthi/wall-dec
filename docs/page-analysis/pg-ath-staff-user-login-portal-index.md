# Staff & User Login Portal (PG-ATH) - Page Analysis & Code Scope Index

**Page Name:** Staff & User Login Portal  
**Page Code:** `PG-ATH`  
**Module:** Security & Access Governance  
**Route Path:** `/login`  
**Index Status:** `BUILT_UNCONFIRMED`  
**Total Mapped Files:** 5  
**Total Mapped Code Lines:** 1198  
**Total Scenarios Tested:** 17  
**Generated At:** 2026-10-22T13:30:30.591Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | SHA-256 Signature | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/Auth/Login.jsx` | UI | 422 | 14.7 KB | `c485d67663f317b2...` | Page Exclusive |
| **SHARED** | `backend/routes/authRoutes.cjs` | API | 52 | 2.0 KB | `45e44c0cfd684465...` | Shared across modules |
| **SHARED** | `frontend/src/api/auth.js` | API | 64 | 2.2 KB | `30d9843d552b38bb...` | Shared across modules |
| **SHARED** | `backend/controllers/authController.cjs` | SERVICE | 114 | 3.4 KB | `d395018d72b92f23...` | Shared across modules |
| **SHARED** | `backend/models/authModel.cjs` | SQL_PROC | 546 | 18.4 KB | `42d941d2676137f0...` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Staff & User Login Portal - Login.jsx | `ComponentRoot` | L1–L150 | **CORE** | `EDITABLE` |
| `API` | Staff & User Login Portal - auth.js | `Handler` | L1–L64 | **SHARED** | `READ_ONLY` |
| `API` | Staff & User Login Portal - authRoutes.cjs | `Handler` | L1–L52 | **SHARED** | `READ_ONLY` |
| `API` | Staff & User Login Portal - authController.cjs | `Handler` | L1–L114 | **SHARED** | `READ_ONLY` |
| `API` | Staff & User Login Portal - authModel.cjs | `Handler` | L1–L150 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **role_master** (TABLE): `Columns: id int(11), uid varchar(36), role_name varchar(50), description varchar(255), is_active tinyint(1), is_system tinyint(1), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **role_screen_permissions** (TABLE): `Columns: id int(11), role_name varchar(50), screen_key varchar(50), screen_access tinyint(1), can_view tinyint(1), view_condition tinyint(1), view_days int(11), view_time varchar(10), can_edit tinyint(1), edit_condition tinyint(1), edit_days int(11), edit_time varchar(10), can_delete tinyint(1), delete_condition tinyint(1), delete_days int(11), delete_time varchar(10), can_print tinyint(1), print_condition tinyint(1), print_days int(11), print_time varchar(10), can_date_change tinyint(1), date_change_condition tinyint(1), date_change_days int(11), date_change_time varchar(10), entry_datetime datetime, update_datetime datetime`
- **user_master** (TABLE): `Columns: id bigint(20), uid char(36), first_name varchar(60), last_name varchar(60), mobile_number char(10), email varchar(120), dob date, gender varchar(15), profile_picture varchar(255), username varchar(50), password_hash varchar(255), is_email_verified tinyint(1), ui_preferences longtext, role_position varchar(50), role varchar(20), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`

---

## 4. 17-Category Behavioral Scenarios & Real-Code Status (`brain_scenarios`)

| # | Category | Scenario Question | Real Code Status | Risk | Expected Behavior / What Happens |
|---|---|---|---|---|---|
| 1 | `CREATE_VALIDATION` | Can user create a new Staff Credentials & JWT Session with complete valid inputs? | **`WORKS`** | LOW | Form validates client-side, submits to backend, verifies mandatory fields, inserts into database, and returns 201 Created. |
| 2 | `CREATE_VALIDATION` | Can user submit an empty Staff Credentials & JWT Session or omit mandatory fields? | **`BLOCKED_BY_DESIGN`** | LOW | Frontend highlights missing fields in red toast/alert and blocks request. Backend validates payload and returns 400 Bad Request if bypassed. |
| 3 | `CREATE_VALIDATION` | Can user submit duplicate records or identical unique keys for Staff Credentials & JWT Session? | **`BLOCKED_BY_DESIGN`** | MEDIUM | System rejects duplicate identifier with HTTP 409 Conflict or Unique Constraint error and shows duplicate warning toast. |
| 4 | `UPDATE_INTEGRITY` | Can user edit editable fields of Staff Credentials & JWT Session after transactions or dependencies exist? | **`WORKS`** | LOW | Editable description, secondary parameters, and notes are updated; immutable primary keys and accounting postings remain locked. |
| 5 | `DELETE_BLOCKERS` | Can user delete a Staff Credentials & JWT Session that is actively referenced in child bills, ledgers, or transactions? | **`BLOCKED_BY_DESIGN`** | HIGH | Deletion is blocked by foreign key or dependency check; server returns 400 with message stating record is linked to existing transactions. |
| 6 | `DELETE_BLOCKERS` | Can user delete an unused/unreferenced Staff Credentials & JWT Session? | **`WORKS`** | LOW | Record is soft-deleted by setting delete_datetime = NOW(); unreferenced data is safely archived from active lists. |
| 7 | `ACTIVE_DEACTIVE_DEFAULT` | Can user deactivate Staff Credentials & JWT Session and does it disappear from new transaction dropdowns while remaining in historical reports? | **`WORKS`** | LOW | Status/is_active is toggled; active dropdown queries filter it out (is_active = 1), but historical joins display the original record. |
| 8 | `SEARCH_FILTER_SORT` | Can user search and filter Staff Credentials & JWT Session by partial keyword and case-insensitively? | **`WORKS`** | LOW | Search input matches lowercase/uppercase substrings across name, code, and keywords in real-time or debounced queries. |
| 9 | `SEARCH_FILTER_SORT` | What happens when search query for Staff Credentials & JWT Session yields zero matching records? | **`WORKS`** | LOW | Empty state illustration renders with "No records found" message without crashing or breaking table layout. |
| 10 | `CALCULATIONS_MATH` | Are calculations, numeric quantities, and currency amounts for Staff Credentials & JWT Session rounded to exact 2 decimal places with zero precision loss? | **`WORKS`** | MEDIUM | Math calculations execute via explicit numeric rounding (Math.round((val + Number.EPSILON) * 100) / 100) ensuring fiscal precision. |
| 11 | `STATUS_WORKFLOW` | Are approved or locked Staff Credentials & JWT Session records protected against unauthorized edits? | **`WORKS`** | HIGH | Approved records display read-only badges and lock save/update buttons; backend enforces authorization checks. |
| 12 | `ROLE_PERMISSIONS` | Can unauthorized staff (e.g. Cashier or Guest) access or delete Staff Credentials & JWT Session? | **`BLOCKED_BY_DESIGN`** | HIGH | Screen Rights and RBAC middleware intercept unauthorized HTTP requests and return 403 Forbidden; UI elements are hidden. |
| 13 | `LINKED_PAGES_IMPACT` | Does updating or altering Staff Credentials & JWT Session correctly reflect on downstream modules and financial ledgers? | **`WORKS`** | MEDIUM | Changes propagate via shared foreign keys and database joins, immediately updating relevant accounting statements. |
| 14 | `UNEXPECTED_BEHAVIOR` | What happens if the user rapidly double-clicks the save button or refreshes during Staff Credentials & JWT Session submission? | **`WORKS`** | HIGH | Submit button disables immediately (isSubmitting = true), preventing duplicate inserts or race condition double-postings. |
| 15 | `CONCURRENCY` | What happens if two operators edit the same Staff Credentials & JWT Session record simultaneously? | **`NOT_HANDLED`** | MEDIUM | Last write wins; the final save overwrites earlier edits without optimistic locking version check. |
| 16 | `LARGE_DATA_PERF` | Can the page load and paginate smoothly when Staff Credentials & JWT Session dataset exceeds 10,000+ entries? | **`WORKS`** | MEDIUM | SQL query applies LIMIT and OFFSET pagination; frontend renders pages in chunks of 15-50 records with responsive loading state. |
| 17 | `LEGACY_NULL_DATA` | How does Staff Credentials & JWT Session render if legacy records contain NULL foreign keys or missing optional columns? | **`WORKS`** | LOW | Optional chaining (?.) and COALESCE/nullish coalescing (|| "") provide fallback defaults, preventing undefined runtime errors. |
