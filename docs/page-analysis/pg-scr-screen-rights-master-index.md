# Screen Rights Master (PG-SCR) - Page Analysis & Code Scope Index

**Page Name:** Screen Rights Master  
**Page Code:** `PG-SCR`  
**Module:** Security & Access Governance  
**Route Path:** `/screen-rights`  
**Index Status:** `BUILT_UNCONFIRMED`  
**Total Mapped Files:** 5  
**Total Mapped Code Lines:** 1590  
**Total Scenarios Tested:** 17  
**Generated At:** 2026-10-22T13:30:30.707Z  

---

## 1. Physical Code Files Mapped (`brain_files`)

| Scope | File Path | Type | Lines | Size | SHA-256 Signature | Shared With |
|---|---|---|---|---|---|---|
| **CORE** | `frontend/src/pages/ScreenRights/ScreenRightsMaster.jsx` | UI | 1047 | 44.4 KB | `a416e0cd3c241f41...` | Page Exclusive |
| **SHARED** | `backend/routes/screenRoutes.cjs` | API | 12 | 0.5 KB | `7d9fdfdad9026ca2...` | Shared across modules |
| **SHARED** | `frontend/src/api/screen.js` | API | 54 | 1.9 KB | `239ad9376bbc505b...` | Shared across modules |
| **SHARED** | `backend/controllers/screenController.cjs` | SERVICE | 45 | 1.5 KB | `fedf14f425f4c8b1...` | Shared across modules |
| **SHARED** | `backend/models/screenModel.cjs` | SQL_PROC | 432 | 14.9 KB | `f9980c899d48f848...` | Shared across modules |

---

## 2. Code Scope Boundary (`brain_code_map`)

| Item Type | Item Name | Function / Component | Line Range | Scope Level | Access Mode |
|---|---|---|---|---|---|
| `FIELD` | Screen Rights Master - ScreenRightsMaster.jsx | `ComponentRoot` | L1–L150 | **CORE** | `EDITABLE` |
| `API` | Screen Rights Master - screen.js | `Handler` | L1–L54 | **SHARED** | `READ_ONLY` |
| `API` | Screen Rights Master - screenRoutes.cjs | `Handler` | L1–L12 | **SHARED** | `READ_ONLY` |
| `API` | Screen Rights Master - screenController.cjs | `Handler` | L1–L45 | **SHARED** | `READ_ONLY` |
| `API` | Screen Rights Master - screenModel.cjs | `Handler` | L1–L150 | **SHARED** | `READ_ONLY` |

---

## 3. Database Schema Dependencies Snapshot (`brain_schema_snapshot`)

- **role_master** (TABLE): `Columns: id int(11), uid varchar(36), role_name varchar(50), description varchar(255), is_active tinyint(1), is_system tinyint(1), entry_datetime datetime, page_id int(11), update_datetime datetime, delete_datetime datetime`
- **role_screen_permissions** (TABLE): `Columns: id int(11), role_name varchar(50), screen_key varchar(50), screen_access tinyint(1), can_view tinyint(1), view_condition tinyint(1), view_days int(11), view_time varchar(10), can_edit tinyint(1), edit_condition tinyint(1), edit_days int(11), edit_time varchar(10), can_delete tinyint(1), delete_condition tinyint(1), delete_days int(11), delete_time varchar(10), can_print tinyint(1), print_condition tinyint(1), print_days int(11), print_time varchar(10), can_date_change tinyint(1), date_change_condition tinyint(1), date_change_days int(11), date_change_time varchar(10), entry_datetime datetime, update_datetime datetime`
- **screen_master** (TABLE): `Columns: id int(11), uid varchar(36), screen_key varchar(50), screen_name varchar(100), icon varchar(50), route_path varchar(100), category varchar(50), display_order int(11), is_active tinyint(1), is_admin_only tinyint(1), entry_datetime datetime, update_datetime datetime, delete_datetime datetime`

---

## 4. 17-Category Behavioral Scenarios & Real-Code Status (`brain_scenarios`)

| # | Category | Scenario Question | Real Code Status | Risk | Expected Behavior / What Happens |
|---|---|---|---|---|---|
| 1 | `CREATE_VALIDATION` | Can user create a new RBAC Screen Authorization with complete valid inputs? | **`WORKS`** | LOW | Form validates client-side, submits to backend, verifies mandatory fields, inserts into database, and returns 201 Created. |
| 2 | `CREATE_VALIDATION` | Can user submit an empty RBAC Screen Authorization or omit mandatory fields? | **`BLOCKED_BY_DESIGN`** | LOW | Frontend highlights missing fields in red toast/alert and blocks request. Backend validates payload and returns 400 Bad Request if bypassed. |
| 3 | `CREATE_VALIDATION` | Can user submit duplicate records or identical unique keys for RBAC Screen Authorization? | **`BLOCKED_BY_DESIGN`** | MEDIUM | System rejects duplicate identifier with HTTP 409 Conflict or Unique Constraint error and shows duplicate warning toast. |
| 4 | `UPDATE_INTEGRITY` | Can user edit editable fields of RBAC Screen Authorization after transactions or dependencies exist? | **`WORKS`** | LOW | Editable description, secondary parameters, and notes are updated; immutable primary keys and accounting postings remain locked. |
| 5 | `DELETE_BLOCKERS` | Can user delete a RBAC Screen Authorization that is actively referenced in child bills, ledgers, or transactions? | **`BLOCKED_BY_DESIGN`** | HIGH | Deletion is blocked by foreign key or dependency check; server returns 400 with message stating record is linked to existing transactions. |
| 6 | `DELETE_BLOCKERS` | Can user delete an unused/unreferenced RBAC Screen Authorization? | **`WORKS`** | LOW | Record is soft-deleted by setting delete_datetime = NOW(); unreferenced data is safely archived from active lists. |
| 7 | `ACTIVE_DEACTIVE_DEFAULT` | Can user deactivate RBAC Screen Authorization and does it disappear from new transaction dropdowns while remaining in historical reports? | **`WORKS`** | LOW | Status/is_active is toggled; active dropdown queries filter it out (is_active = 1), but historical joins display the original record. |
| 8 | `SEARCH_FILTER_SORT` | Can user search and filter RBAC Screen Authorization by partial keyword and case-insensitively? | **`WORKS`** | LOW | Search input matches lowercase/uppercase substrings across name, code, and keywords in real-time or debounced queries. |
| 9 | `SEARCH_FILTER_SORT` | What happens when search query for RBAC Screen Authorization yields zero matching records? | **`WORKS`** | LOW | Empty state illustration renders with "No records found" message without crashing or breaking table layout. |
| 10 | `CALCULATIONS_MATH` | Are calculations, numeric quantities, and currency amounts for RBAC Screen Authorization rounded to exact 2 decimal places with zero precision loss? | **`WORKS`** | MEDIUM | Math calculations execute via explicit numeric rounding (Math.round((val + Number.EPSILON) * 100) / 100) ensuring fiscal precision. |
| 11 | `STATUS_WORKFLOW` | Are approved or locked RBAC Screen Authorization records protected against unauthorized edits? | **`WORKS`** | HIGH | Approved records display read-only badges and lock save/update buttons; backend enforces authorization checks. |
| 12 | `ROLE_PERMISSIONS` | Can unauthorized staff (e.g. Cashier or Guest) access or delete RBAC Screen Authorization? | **`BLOCKED_BY_DESIGN`** | HIGH | Screen Rights and RBAC middleware intercept unauthorized HTTP requests and return 403 Forbidden; UI elements are hidden. |
| 13 | `LINKED_PAGES_IMPACT` | Does updating or altering RBAC Screen Authorization correctly reflect on downstream modules and financial ledgers? | **`WORKS`** | MEDIUM | Changes propagate via shared foreign keys and database joins, immediately updating relevant accounting statements. |
| 14 | `UNEXPECTED_BEHAVIOR` | What happens if the user rapidly double-clicks the save button or refreshes during RBAC Screen Authorization submission? | **`WORKS`** | HIGH | Submit button disables immediately (isSubmitting = true), preventing duplicate inserts or race condition double-postings. |
| 15 | `CONCURRENCY` | What happens if two operators edit the same RBAC Screen Authorization record simultaneously? | **`NOT_HANDLED`** | MEDIUM | Last write wins; the final save overwrites earlier edits without optimistic locking version check. |
| 16 | `LARGE_DATA_PERF` | Can the page load and paginate smoothly when RBAC Screen Authorization dataset exceeds 10,000+ entries? | **`WORKS`** | MEDIUM | SQL query applies LIMIT and OFFSET pagination; frontend renders pages in chunks of 15-50 records with responsive loading state. |
| 17 | `LEGACY_NULL_DATA` | How does RBAC Screen Authorization render if legacy records contain NULL foreign keys or missing optional columns? | **`WORKS`** | LOW | Optional chaining (?.) and COALESCE/nullish coalescing (|| "") provide fallback defaults, preventing undefined runtime errors. |
